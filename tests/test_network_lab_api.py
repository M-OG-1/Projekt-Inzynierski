"""Testy HTTP laboratorium. Działają z zainstalowanym Flask i testową bazą SQLite."""

import tempfile
import unittest

from local_firewall_server import create_app
from projekt_inzynierski.modules.firewall import network_lab


class NetworkLabApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.app = create_app(self.temp.name)
        self.app.testing = True
        self.client = self.app.test_client()

    def tearDown(self):
        self.app.db.close()
        self.temp.cleanup()

    def sign_in_student(self):
        response = self.client.post('/api/register', data={
            'login': 'student_lab', 'password': 'TestPass_2026',
        })
        self.assertEqual(response.status_code, 201)
        response = self.client.post('/api/login', data={
            'login': 'student_lab', 'password': 'TestPass_2026',
        })
        self.assertEqual(response.status_code, 200)

    def test_guest_cannot_access_lab(self):
        self.assertEqual(self.client.get('/api/modules/firewall/network-lab').status_code, 401)
        self.assertEqual(self.client.post('/api/modules/firewall/network-lab/run', json={
            'policy': network_lab.STARTER_POLICY,
        }).status_code, 401)

    def test_student_gets_manifest(self):
        self.sign_in_student()
        response = self.client.get('/api/modules/firewall/network-lab')
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data['api_status'], 'OK')
        self.assertEqual(len(data['data']['zones']), 6)
        self.assertEqual(len(data['data']['devices']), 8)

    def test_student_runs_simulation(self):
        self.sign_in_student()
        response = self.client.post('/api/modules/firewall/network-lab/run', json={
            'policy': network_lab.STARTER_POLICY,
        })
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data['data']['passed'], 11)
        self.assertEqual(data['data']['total'], 15)

    def test_invalid_configuration_gives_400(self):
        self.sign_in_student()
        response = self.client.post('/api/modules/firewall/network-lab/run', json={
            'policy': {'rules': [], 'default_action': 'OPEN'},
        })
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.get_json()['api_status'], 'ERROR')

    def test_oversize_payload_is_rejected(self):
        self.sign_in_student()
        response = self.client.post('/api/modules/firewall/network-lab/run',
                                    data='{' + ' ' * 20000 + '}',
                                    content_type='application/json')
        self.assertEqual(response.status_code, 413)


if __name__ == '__main__':
    unittest.main()
