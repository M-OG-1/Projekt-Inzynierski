"""Testy kontraktu Mikołaja: api_status/data i dostęp administracyjny S04."""
import unittest
import tempfile
from local_firewall_server import create_app
from projekt_inzynierski.core.util import new_user
from test_firewall_section04 import solution_e01, solution_e02, solution_e03


class FirewallSection04ApiTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.app = create_app(self.tmp.name)
        self.app.testing = True
        self.client = self.app.test_client()

    def tearDown(self):
        self.app.db.connection.close()
        self.tmp.cleanup()

    def login_admin(self):
        self.assertEqual(self.client.post('/api/login', data={'login':'admin','password':'admin'}).status_code,302)

    def test_curriculum_marks_s04_ready(self):
        self.login_admin()
        result = self.client.get('/api/modules/firewall/curriculum')
        self.assertEqual(result.status_code, 200)
        s04 = next(s for s in result.json['data']['sections'] if s['id']=='s04')
        self.assertEqual({e['implementation_status'] for e in s04['exercises']}, {'ready'})

    def test_admin_gets_lesson(self):
        self.login_admin()
        result=self.client.get('/api/modules/firewall/lessons/s04-l02')
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json['api_status'], 'OK')
        self.assertGreaterEqual(len(result.json['data']['blocks']), 3)

    def test_guest_cannot_read_or_submit(self):
        self.assertEqual(self.client.get('/api/modules/firewall/lessons/s04-l01').status_code, 401)
        self.assertEqual(self.client.get('/api/modules/firewall/exercises/s04-e01').status_code, 401)
        self.assertEqual(self.client.post('/api/modules/firewall/exercises/s04-e01/submit', json=solution_e01()).status_code, 401)
        self.assertEqual(self.client.post('/api/modules/firewall/exercises/s04-e01/simulate', json={}).status_code, 401)

    def test_non_admin_cannot_simulate(self):
        new_user('student','pass123',1,self.app.db)
        self.client.post('/api/login', data={'login':'student','password':'pass123'})
        result=self.client.post('/api/modules/firewall/exercises/s04-e01/simulate', json={})
        self.assertEqual((result.status_code,result.json['api_status']), (403,'ERROR'))

    def test_admin_gets_editor_without_probes(self):
        self.login_admin()
        result = self.client.get('/api/modules/firewall/exercises/s04-e02')
        self.assertEqual((result.status_code, result.json['api_status']), (200, 'OK'))
        self.assertEqual(result.json['data']['editor_type'], 'firewall_rules')
        self.assertEqual(len(result.json['data']['initial_rules']), 2)
        self.assertNotIn('criteria', result.json['data'])

    def test_admin_submit_all_three(self):
        self.login_admin()
        for key,payload in [('s04-e01', solution_e01()),('s04-e02', solution_e02()),('s04-e03', solution_e03())]:
            with self.subTest(key=key):
                result = self.client.post(f'/api/modules/firewall/exercises/{key}/submit',json=payload)
                self.assertEqual(result.status_code, 200)
                self.assertEqual(set(result.json), {'api_status','data'})
                self.assertTrue(result.json['data']['passed'])

    def test_simulation_returns_which_rule_matched(self):
        self.login_admin()
        result = self.client.post('/api/modules/firewall/exercises/s04-e01/simulate',json={
            'policy':solution_e01(),
            'packet':{'source':'192.168.10.11','destination':'192.168.10.50','protocol':'TCP','destination_port':443},
        })
        self.assertEqual((result.status_code,result.json['api_status']), (200,'OK'))
        self.assertEqual(result.json['data']['matched_rule'],1)
        self.assertEqual(result.json['data']['action'],'DENY')

    def test_invalid_rule_returns_standard_error(self):
        self.login_admin()
        result=self.client.post('/api/modules/firewall/exercises/s04-e01/submit',json={'rules':[{'source':'bad','destination':'a'}]})
        self.assertEqual((result.status_code,result.json['api_status']), (400,'ERROR'))
        self.assertIn('message',result.json['data'])

    def test_invalid_packet_returns_standard_error(self):
        self.login_admin()
        result=self.client.post('/api/modules/firewall/exercises/s04-e01/simulate',json={
            'policy':solution_e01(),'packet':{'source':'bad', 'destination':'192.168.10.50','protocol':'TCP','destination_port':443}
        })
        self.assertEqual((result.status_code,result.json['api_status']), (400,'ERROR'))

    def test_payload_limit(self):
        self.login_admin()
        result=self.client.post('/api/modules/firewall/exercises/s04-e01/simulate',json={'spam':'z'*10000})
        self.assertEqual(result.status_code,413)


if __name__ == '__main__':
    unittest.main()
