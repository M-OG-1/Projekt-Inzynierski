"""
Copyright (C) 2026 Mikołaj Ostoja-Gajewski
This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or
distribute this software, either in source code form or as a compiled
binary, for any purpose, commercial or non-commercial, and by any
means.

In jurisdictions that recognize copyright laws, the author or authors
of this software dedicate any and all copyright interest in the
software to the public domain. We make this dedication for the benefit
of the public at large and to the detriment of our heirs and
successors. We intend this dedication to be an overt act of
relinquishment in perpetuity of all present and future rights to this
software under copyright law.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR
OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.

For more information, please refer to <https://unlicense.org/>
"""

import base64
import datetime
import hashlib
import hmac
import os
import time
from types import NoneType
from typing import Any

from flask import jsonify, Response

from projekt_inzynierski.core.config import config_instance
from projekt_inzynierski.core.database import DatabaseAccess

def hash_password(password: bytes, hash_salt: bytes) -> bytes:
    return hashlib.scrypt(password, salt=hash_salt, n=2**17, r=8, p=1, dklen=32, maxmem=256 * 1024 * 1024)

def check_password(login: str, password: str, db: DatabaseAccess) -> bool:
    k, salt = db.get_password_hash_and_salt(login)
    if not k or not salt:
        return False
    h = hash_password(bytes(password, 'utf-16'), salt)
    return hmac.compare_digest(k, h)

def new_password(password: str) -> tuple[bytes, bytes]:
    salt = os.urandom(16)
    return hash_password(bytes(password, 'utf-16'), salt), salt

def change_password(user_id: int, password: str, db: DatabaseAccess) -> bool:
    k, salt = new_password(password)
    return db.set_password(user_id, k, salt)

def new_user(login: str, password: str, perms: int, db: DatabaseAccess, alias=None) -> bool:
    k, salt = new_password(password)
    if k:
        return db.create_user(login, k, salt, perms, alias if alias else login)
    return False

def generate_token(login: str, db: DatabaseAccess) -> bytes | NoneType:
    user_id = db.get_user_id(login)
    if not user_id:
        return None
    token = os.urandom(32)
    stamp = int(time.time()) + config_instance["token_duration"]

    if db.put_token_raw(user_id, token, stamp):
        return base64.encodebytes(token)
    return None

def user_id_by_token(token: bytes, db: DatabaseAccess) -> int | NoneType:
    user_id, expiration = db.get_user_and_expiration(token)
    if not user_id or not expiration or expiration <= int(time.time()):
        return None
    return user_id

def user_id_by_token_refresh(token: bytes, db: DatabaseAccess) -> int | NoneType:
    user_id, expiration = db.get_user_and_expiration(token)
    if not user_id or not expiration or expiration <= int(time.time()):
        return None
    db.put_token(user_id, token, int(time.time()) + config_instance["token_duration"])
    return user_id

def user_info(user_id: int, db: DatabaseAccess) -> dict | NoneType:
    data = db.get_user_data(user_id)
    return data

def clear_token(token: bytes, db: DatabaseAccess):
    db.remove_token(token)

def api_response(data: Any = None, message=None) -> Response:
    if message:
        return jsonify({"api_status": "OK", "message": message, "data": data if data else {}})
    return jsonify({"api_status": "OK", "data": data if data else {}})

def api_error(data: Any = None, message=None) -> Response:
    if message:
        return jsonify({"api_status": "FAILED", "message": message, "data": data if data else {}})
    return jsonify({"api_status": "FAILED", "data": data if data else {}})


