"""Integracja audytu z istniejącym formatem API oraz kontrolą dostępu."""
import tempfile
import unittest

from local_firewall_server import create_app
from projekt_inzynierski.core.util import new_user
from test_firewall_section04 import solution_e03


class FirewallAuditApiTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.app = create_app(self.tmp.name)
        self.app.testing = True
        self.client = self.app.test_client()

    def tearDown(self):
        self.app.db.connection.close()
        self.tmp.cleanup()

    def admin(self):
        self.assertEqual(self.client.post('/api/login', data={
            'login':'admin', 'password':'admin'
        }).status_code, 302)

    def test_admin_gets_audit_in_api_envelope(self):
        self.admin()
        reply = self.client.post('/api/modules/firewall/exercises/s04-e03/audit', json=solution_e03())
        self.assertEqual(reply.status_code, 200)
        self.assertEqual(set(reply.json), {'api_status','data'})
        self.assertEqual(reply.json['api_status'], 'OK')
        self.assertEqual(reply.json['data']['status'], 'ok')
        self.assertFalse(reply.json['data']['is_grading'])
        self.assertEqual(len(reply.json['data']['rules']),3)

    def test_admin_broad_allow_reports_unexpected_access(self):
        self.admin()
        payload=solution_e03()
        payload['rules'][0]['source']='0.0.0.0/0'
        reply=self.client.post('/api/modules/firewall/exercises/s04-e03/audit', json=payload)
        self.assertEqual(reply.status_code,200)
        self.assertEqual(reply.json['data']['status'], 'issues')
        self.assertGreater(reply.json['data']['comparison']['unexpected_allow_regions'],0)

    def test_guest_and_student_cannot_use_audit(self):
        path='/api/modules/firewall/exercises/s04-e03/audit'
        self.assertEqual(self.client.post(path,json=solution_e03()).status_code,401)
        new_user('student','pass123',1,self.app.db)
        self.client.post('/api/login',data={'login':'student','password':'pass123'})
        reply=self.client.post(path,json=solution_e03())
        self.assertEqual((reply.status_code,reply.json['api_status']), (403,'ERROR'))

    def test_invalid_input_and_unknown_exercise_use_standard_errors(self):
        self.admin()
        path='/api/modules/firewall/exercises/s04-e03/audit'
        for payload in ({}, {'rules':[{'action':'ALLOW'}]}, {'rules': 'wrong'}):
            with self.subTest(payload=payload):
                reply=self.client.post(path,json=payload)
                self.assertEqual((reply.status_code,reply.json['api_status']), (400,'ERROR'))
                self.assertIn('message',reply.json['data'])
        self.assertEqual(self.client.post('/api/modules/firewall/exercises/s01-e01/audit',json={}).status_code,404)
        too_large=self.client.post(path,json={'rules':'a'*9000})
        self.assertEqual(too_large.status_code,413)

if __name__ == '__main__':
    unittest.main()
