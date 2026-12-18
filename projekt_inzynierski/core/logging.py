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
import datetime
import os
from io import TextIOWrapper
from types import NoneType

access_log: TextIOWrapper | NoneType = None
common_log: TextIOWrapper | NoneType = None

def log_init(log_dir_path: str):
    if not os.path.exists(log_dir_path):
        os.mkdir(log_dir_path)
    elif not os.path.isdir(log_dir_path):
        raise RuntimeError("Log dir is not a dir???")

    global access_log, common_log

    t = str(datetime.datetime.now().timestamp())

    p = log_dir_path + os.sep + t + "_access.log"
    access_log = open(p, "w")
    access_log.write("Category;Timestamp;IP;Path;Message\n")
    access_log.flush()

    p = log_dir_path + os.sep + t + "_common.log"
    common_log = open(p, "w")
    common_log.write("Category;Timestamp;Message\n")
    common_log.flush()


def log_bad_request(ip: str, path: str, message="", user_id=-1):
    _log_access("BAD_REQUEST", ip, path, message, user_id)

def log_unauthorized(ip: str, path: str, message="", user_id=-1):
    _log_access("UNAUTHORIZED", ip, path, message, user_id)

def log_access_info(ip: str, path: str, message="", user_id=-1):
    _log_access("INFO", ip, path, message, user_id)

def log_info(message: str):
    _log_common("INFO", message)

def _log_common(category: str, message: str, ):
    global common_log
    message = message.replace(";", "_SEMICOLON_")
    stamp = str(datetime.datetime.now().timestamp())

    common_log.write(category + ";" + stamp + ";" + message + "\n")
    common_log.flush()

def _log_access(category: str, ip: str, path: str, message: str, user_id: int):
    global access_log
    message = message.replace(";", "_SEMICOLON_")
    stamp = str(datetime.datetime.now().timestamp())

    access_log.write(category + ";" + stamp + ";" + ip + ";" + path + ";" + str(user_id) + ";" + message + "\n")
    access_log.flush()