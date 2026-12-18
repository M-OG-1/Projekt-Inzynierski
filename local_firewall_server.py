"""Local development launcher with the firewall curriculum API enabled.

The original backend is left untouched. Run from the repository root:

    python local_firewall_server.py

Do not use the Flask development server for production deployments.
"""

from projekt_inzynierski.core.server import AppServer
from projekt_inzynierski.modules.firewall.api import register_firewall_api
from projekt_inzynierski.modules.security_training.api import register_security_training_api


def create_app(root_path='.'):
    app = AppServer('projekt', root_path)
    register_firewall_api(app)
    register_security_training_api(app)
    return app


if __name__ == '__main__':
    create_app().run(host='127.0.0.1', port=5000, threaded=False)
