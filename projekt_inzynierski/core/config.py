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


