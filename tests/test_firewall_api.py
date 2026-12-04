"""Integration tests for the new, read-only firewall curriculum endpoint."""
import tempfile
import unittest

from local_firewall_server import create_app
from projekt_inzynierski.core.util import new_user


class FirewallApiTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.app = create_app(self.directory.name)
        self.app.testing = True
        self.client = self.app.test_client()

    def tearDown(self):
        self.app.db.connection.close()
        self.directory.cleanup()

    def test_requires_login_and_standard_error_format(self):
        response = self.client.get('/api/modules/firewall/curriculum')
        self.assertEqual(response.status_code, 401)
        self.assertEqual(set(response.json), {'api_status', 'data'})
        self.assertEqual(response.json['api_status'], 'ERROR')
        self.assertIn('message', response.json['data'])

    def test_regular_user_cannot_access_admin_data(self):
        self.assertTrue(new_user('student', 'test1234', 1, self.app.db))
        self.client.post('/api/login', data={'login': 'student', 'password': 'test1234'})
        response = self.client.get('/api/modules/firewall/curriculum')
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json['api_status'], 'ERROR')

    def test_admin_receives_curriculum_with_standard_envelope(self):
        login = self.client.post('/api/login', data={'login': 'admin', 'password': 'admin'})
        self.assertEqual(login.status_code, 302)
        response = self.client.get('/api/modules/firewall/curriculum')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(set(response.json), {'api_status', 'data'})
        self.assertEqual(response.json['api_status'], 'OK')
        self.assertEqual(len(response.json['data']['sections']), 6)
        self.assertEqual(sum(len(s['lessons']) for s in response.json['data']['sections']), 18)
        self.assertEqual(sum(len(s['exercises']) for s in response.json['data']['sections']), 18)
        states = {ex['id']: ex['implementation_status']
                  for section in response.json['data']['sections']
                  for ex in section['exercises']}
        self.assertEqual(sum(value == 'ready' for value in states.values()), 6)
        self.assertEqual(sum(value == 'planned' for value in states.values()), 12)


if __name__ == '__main__':
    unittest.main()
