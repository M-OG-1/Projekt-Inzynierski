"""
Copyright (C) 2026 Mikołaj Ostoja-Gajewski

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR
OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.

"""

import base64
import os
import sqlite3
from functools import wraps
from types import NoneType

from flask import Flask, request, redirect, session, render_template, send_file, make_response, url_for, Response

from . import util
from .admin_queries import read_admin_query
from .config import get_config, init_config
from .database import DatabaseAccess
from .logging import log_init, log_bad_request, log_info, log_unauthorized, log_access_info
from .util import check_password, new_user, generate_token, user_id_by_token_refresh, user_info, user_id_by_token, \
    clear_token, api_response, api_error, api_error, api_response

TOKEN_COOKIE_NAME = "auth_token"
TOKEN_STR_ENCODING = "ascii"

decorator_counter = 0
class AppServer(Flask):

    def devel_start(self):
        self.run(host=get_config()["bind_address"], ssl_context=("cert.pem", "key.pem"))

    # TODO: Przetestować na nginx
    def _get_request_ip(self):
        if self.proxy_ip_header:
            return request.environ.get(self.proxy_ip_header, request.remote_addr)
        return request.remote_addr

    def __init__(self, import_name: str, root_path: str, proxy_ip_header: str | NoneType):
        super().__init__(import_name, static_url_path="/assets", static_folder="assets")
        init_config(self.root_path + os.sep + "app_config.json")
        log_init(self.root_path + os.sep + "logs")
        log_info("Server Init")
        self.db_path = root_path + os.sep + "data.db"
        self.db = DatabaseAccess(self.db_path)
        self.proxy_ip_header = proxy_ip_header
        if self.db.first_init:
            new_user("admin", "admin", 100, self.db)

        def check_auth(perm_level):
            def _decorator(func):
                @wraps(func)
                def _wrapper():
                    perms_check = False
                    user_id = -1
                    if TOKEN_COOKIE_NAME in request.cookies.keys():
                        token = bytes(request.cookies[TOKEN_COOKIE_NAME].strip(), TOKEN_STR_ENCODING)
                        if get_config()["auto_refresh_tokens"]:
                            user_id = user_id_by_token_refresh(token, self.db)
                        else:
                            user_id = user_id_by_token(token, self.db)
                        if user_id:
                            if perm_level > 0:
                                info = user_info(user_id, self.db)
                                if info:
                                    if info["perms"] >= perm_level:
                                        return func(user_id, token)
                                    else:
                                        perms_check = True
                            else:
                                return func(user_id, token)

                    if "api" in request.path:
                        if perms_check:
                            log_unauthorized(self._get_request_ip(), request.path, "API access, failed permissions check", user_id)
                        else:
                            log_unauthorized(self._get_request_ip(), request.path, "API access", user_id)
                        r = api_error(message="Unauthorized")
                    else:
                        if perms_check:
                            log_unauthorized(self._get_request_ip(), request.path, "Resource access, failed permissions check", user_id)
                        else:
                            log_unauthorized(self._get_request_ip(), request.path, "Resource access", user_id)
                        r = redirect(url_for("root_route"))
                    r.headers["WWW-Authenticate"] = "Bearer"
                    return r

                return _wrapper
            return _decorator

        @self.route("/")
        def root_route():
            return render_template("index.html")

        @self.route("/home")
        @check_auth(0)
        def user_route(user_id, token) -> tuple[str, int]:
            return render_template("index.html"), 200

        @self.route("/moderator-panel")
        @check_auth(2)
        def moderator_route(user_id, token) -> tuple[str, int]:
            return render_template("index.html"), 200

        @self.route("/admin")
        @check_auth(3)
        def admin_route(user_id, token) -> tuple[str, int]:
            return render_template("index.html"), 200

        @self.route("/favicon.ico")
        def favicon():
            return send_file("assets/favicon.ico", mimetype="image/x-icon")

#       API

        @self.route("/api/login", methods=["POST"])
        def login():
            if "login" not in request.form.keys():
                log_bad_request(self._get_request_ip(), request.path, "No username provided")
                return api_error(message="No username provided"), 400
            l = request.form["login"]
            if "password" not in request.form.keys():
                log_bad_request(self._get_request_ip(), request.path, "No password provided")
                return api_error(message="No password provided"), 400
            p = request.form["password"]
            s = check_password(l, p, self.db)
            if s:
                token = generate_token(l, self.db)
                if token:
                    # r = redirect(url_for("user_route"))
                    log_access_info(self._get_request_ip(), request.path, "Logged in as: " + l)

                    r = api_response(message="Logged in successfully, cookie set")
                    r.set_cookie(TOKEN_COOKIE_NAME, token.decode(TOKEN_STR_ENCODING))
                    return r, 200
            log_unauthorized(self._get_request_ip(), request.path, "Login failed for username: " + l)
            return api_error(message="Failed to log in"), 401

        @self.route("/api/logout", methods = ["GET", "POST"])
        @check_auth(0)
        def logout(user_id, token):
            clear_token(token, self.db)
            # r = redirect(url_for("root_route"))
            log_access_info(self._get_request_ip(), request.path, "Logout", user_id)
            r = api_response(message="Logged out successfully")
            r.set_cookie(TOKEN_COOKIE_NAME, '', expires=0)
            return r

        @self.route("/api/register", methods=["POST"])
        def register():
            if "login" not in request.form.keys():
                log_bad_request(self._get_request_ip(), request.path, "No username provided")
                return api_error(message="No username provided"), 400
            l = request.form["login"]
            if "password" not in request.form.keys():
                log_bad_request(self._get_request_ip(), request.path, "No password provided")
                return api_error(message="No password provided"), 400
            p = request.form["password"]
            if "alias" in request.form.keys():
                s = new_user(l, p, 1, self.db, alias=request.form["alias"])
            else:
                s = new_user(l, p, 1, self.db)

            if s:
                log_access_info(self._get_request_ip(), request.path, "New user registered: " + l)
                return api_response(), 201
            log_access_info(self._get_request_ip(), request.path, "Registration failed")
            return api_response(), 400

        @self.route("/api/change_password", methods=["POST"])
        @check_auth(0)
        def change_password(user_id, token):
            if "password" not in request.form.keys():
                log_bad_request(self._get_request_ip(), request.path, "No password provided")
                return api_error(message="No password provided"), 400

            p = request.form["password"]
            if util.change_password(user_id, p, self.db):
                log_access_info(self._get_request_ip(), request.path, "Password changed", user_id)
                return api_response(), 200
            return api_error(), 400


        @self.route("/api/own_data")
        @check_auth(0)
        def own_data(user_id, token) -> tuple[Response, int]:
            i = user_info(user_id, self.db)
            if not i:
                i = {}
            i["completed_modules"] = self.db.get_complete_modules(user_id)
            log_access_info(self._get_request_ip(), request.path, "Requested own data", user_id)
            return api_response(i), 200

        @self.route("/api/own_module_progress")
        @check_auth(0)
        def own_module_progress(user_id, token) -> tuple[Response, int]:
            p = self.db.get_module_progress(user_id)
            if p is None:
                return api_response(), 200
            log_access_info(self._get_request_ip(), request.path, "Requested own module progress", user_id)
            return api_response(p), 200

#       API Dla adminów

        @self.route("/api/get_config", methods=["GET"])
        @check_auth(3)
        def get_config_r(user_id, token) -> tuple[Response, int]:
            log_access_info(self._get_request_ip(), request.path, "Requested config", user_id)
            return api_response(data=get_config()), 200

        @self.route("/api/set_config_value", methods=["POST"])
        @check_auth(3)
        def set_config_value(user_id, token) -> tuple[Response, int]:
            if "key" not in request.form.keys():
                log_bad_request(self._get_request_ip(), request.path, "No key provided")
                return api_error(message="No key provided"), 400
            key = request.form["query"]

            if "value" not in request.form.keys():
                log_bad_request(self._get_request_ip(), request.path, "No value provided")
                return api_error(message="No value provided"), 400
            value = request.form["query"]
            if get_config().set_guess_type(key, value):
                get_config().save()
                log_access_info(self._get_request_ip(), request.path, "Modified config: " + key + " = " + value, user_id)
                return api_response(), 200
            return api_error(message="Failed to set value"), 400


        # @self.route("/api/sql", methods=["POST"])
        # @check_auth(3)
        # def sql(user_id, token) -> tuple[Response, int]:
        #     if "query" not in request.form.keys():
        #         return api_error(message="No query provided"), 400
        #     q = request.form["query"]
        #     r = self.db.query(q)
        #     r2 = []
        #     for row in r:
        #         rv = []
        #         for e in row:
        #             if type(e) == bytes:
        #                 rv.append(e.decode('utf-8'))
        #             else:
        #                 rv.append(e)
        #         r2.append(rv)
        #     return api_response(data=r2), 200


        """
        Copyright (C) 2026 Makary Olejarczyk
        """

        @self.route("/api/sql", methods=["POST"])
        @check_auth(3)
        def sql(user_id, token) -> tuple[Response, int]:
            query = request.form.get("query", "").strip()
            if not query or len(query) > 4000:
                log_bad_request(self._get_request_ip(), request.path, "Invalid SQL Query")
                return api_error(message="Wpisz zapytanie o długości do 4000 znaków."), 400
            try:
                log_access_info(self._get_request_ip(), request.path, "Executing SQL Query: " + query, user_id)
                result = read_admin_query(self.db_path, query)
            except ValueError as exc:
                return api_error(message=str(exc)), 400
            except sqlite3.Error as exc:
                if getattr(exc, "sqlite_errorcode", None) == sqlite3.SQLITE_INTERRUPT:
                    return api_error(message="Zapytanie trwało za długo. Zawęź zakres danych."), 400
                return api_error(message="Sprawdź składnię zapytania i użyj dostępnych tabel oraz kolumn."), 400
            return api_response(data=result), 200

