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
import json
import os
import pathlib
from types import NoneType
from typing import Any


class Config(dict):
    def __init__(self, path: str):
        super().__init__()
        self.path = path
        self["token_duration"] = 60 * 60 * 2
        self["auto_refresh_tokens"] = True
        self["bind_address"] = "0.0.0.0"
        self["port"] = 8000

    def save(self):
        self.write_to_file()

    def set(self, key: str, value: Any) -> bool:
        if key not in self.keys():
            return False
        self[key] = value
        return True

    def set_guess_type(self, key: str, value: str) -> bool:
        if key not in self.keys():
            return False
        prev = self[key]
        try:
            v = type(prev)(value)
            if type(v) == type(prev):
                self[key] = v
                return True
            return False
        except Exception:
            return False

    def write_to_file(self) -> bool:
        s = json.dumps(self, indent=4)
        try:
            fd = open(self.path, "w")
            fd.write(s)
            fd.flush()
            fd.close()
            return True
        except Exception:
            return False

    def load_from_file(self) -> bool:
        try:
            fd = open(self.path, "r")
            s = fd.read()
            d = json.loads(s)
            for k in d.keys():
                self.set_guess_type(k, d[k])
            return True
        except Exception:
            return False

    def try_load(self):
        if os.path.isfile(self.path):
            self.load_from_file()

config_instance: Config | NoneType = None

def get_config():
    return config_instance

def init_config(path: str):
    global config_instance
    config_instance = Config(path)
    config_instance.try_load()
    config_instance.save()


