from .core.config import get_config
from .core.server import AppServer
from .modules.firewall.api import register_firewall_api

import os

# TODO:
#  - Przetestować odzyskiwanie ip z za proxy
#  - Parametry wywołania

server = AppServer("projekt", ".", None)
register_firewall_api(server)


if "DEVEL" in os.environ.keys():
    server.devel_start()
else:
    import waitress
    waitress.serve(server, host=get_config()["bind_address"], port=get_config()["port"])

