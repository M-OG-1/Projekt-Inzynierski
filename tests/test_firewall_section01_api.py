"""Integration tests for the administrator-only exercise preview API."""
import json
import tempfile
import unittest

from local_firewall_server import create_app
from projekt_inzynierski.core.util import new_user
from test_firewall_section01 import correct_s01_e01, correct_s01_e03


class FirewallSection01ApiTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.app = create_app(self.directory.name)
        self.app.testing = True
        self.client = self.app.test_client()

    def tearDown(self):
        self.app.db.connection.close()
        self.directory.cleanup()

    def login_admin(self):
        self.assertEqual(self.client.post('/api/login', data={'login': 'admin', 'password': 'admin'}).status_code, 302)

    def test_guest_may_not_read_lesson(self):
        result = self.client.get('/api/modules/firewall/lessons/s01-l01')
        self.assertEqual((result.status_code, result.json['api_status']), (401, 'ERROR'))

    def test_guest_may_not_submit(self):
        result = self.client.post('/api/modules/firewall/exercises/s01-e01/submit', json=correct_s01_e01())
        self.assertEqual((result.status_code, result.json['api_status']), (401, 'ERROR'))

    def test_regular_user_may_not_submit(self):
        new_user('student', 'test1234', 1, self.app.db)
        self.client.post('/api/login', data={'login': 'student', 'password': 'test1234'})
        result = self.client.post('/api/modules/firewall/exercises/s01-e01/submit', json=correct_s01_e01())
        self.assertEqual((result.status_code, result.json['api_status']), (403, 'ERROR'))

    def test_admin_gets_full_lesson(self):
        self.login_admin()
        result = self.client.get('/api/modules/firewall/lessons/s01-l01')
        self.assertEqual(result.status_code, 200)
        self.assertEqual(set(result.json), {'api_status', 'data'})
        self.assertEqual(len(result.json['data']['blocks']), 2)

    def test_admin_gets_exercise_without_solution(self):
        self.login_admin()
        result = self.client.get('/api/modules/firewall/exercises/s01-e03')
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json['data']['max_points'], 30)
        self.assertEqual(len(result.json['data']['fields']), 3)
        self.assertNotIn('correct_answer', json.dumps(result.json))

    def test_admin_can_submit_working_solution(self):
        self.login_admin()
        result = self.client.post('/api/modules/firewall/exercises/s01-e01/submit', json=correct_s01_e01())
        self.assertEqual(result.status_code, 200)
        self.assertEqual(set(result.json), {'api_status', 'data'})
        self.assertTrue(result.json['data']['passed'])
        self.assertEqual(result.json['data']['earned_points'], 10)

    def test_admin_can_submit_valid_alternate_vlsm_plan(self):
        self.login_admin()
        result = self.client.post('/api/modules/firewall/exercises/s01-e03/submit', json=correct_s01_e03())
        self.assertEqual(result.status_code, 200)
        self.assertTrue(result.json['data']['passed'])

    def test_unsupported_exercise_is_404(self):
        self.login_admin()
        result = self.client.post('/api/modules/firewall/exercises/s02-e01/submit', json={})
        self.assertEqual((result.status_code, result.json['api_status']), (404, 'ERROR'))

    def test_invalid_json_is_400(self):
        self.login_admin()
        result = self.client.post('/api/modules/firewall/exercises/s01-e01/submit', data='invalid-json', content_type='application/json')
        self.assertEqual((result.status_code, result.json['api_status']), (400, 'ERROR'))

    def test_valid_json_wrong_type_is_400(self):
        self.login_admin()
        result = self.client.post('/api/modules/firewall/exercises/s01-e01/submit', json=['not-an-object'])
        self.assertEqual((result.status_code, result.json['api_status']), (400, 'ERROR'))

    def test_excessively_large_payload_is_413(self):
        self.login_admin()
        result = self.client.post('/api/modules/firewall/exercises/s01-e01/submit', json={'spam': 'x' * 9000})
        self.assertEqual((result.status_code, result.json['api_status']), (413, 'ERROR'))


if __name__ == '__main__':
    unittest.main()
