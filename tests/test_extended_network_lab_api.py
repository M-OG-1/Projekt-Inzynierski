"""Testy kontraktów API laboratorium przy użyciu tymczasowej bazy SQLite."""
import tempfile
import unittest

from local_firewall_server import create_app
from projekt_inzynierski.modules.firewall import extended_lab


class ExtendedLabApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.app = create_app(self.temp.name)
        self.app.testing = True
        self.client = self.app.test_client()

    def tearDown(self):
        self.app.db.close()
        self.temp.cleanup()

    def sign_in_student(self):
        resp = self.client.post('/api/register', data={'login': 'student_lab_2026', 'password': 'StrongPass_2026'})
        self.assertEqual(resp.status_code, 201)
        resp = self.client.post('/api/login', data={'login': 'student_lab_2026', 'password': 'StrongPass_2026'})
        self.assertEqual(resp.status_code, 200)

    def test_guest_requires_auth_for_all_apis(self):
        self.assertEqual(self.client.get('/api/modules/firewall/network-lab?mission=dmz-v1').status_code, 401)
        self.assertEqual(self.client.post('/api/modules/firewall/network-lab/run', json={}).status_code, 401)
        self.assertEqual(self.client.post('/api/modules/firewall/network-lab/probe', json={}).status_code, 401)

    def test_each_mission_loads_with_metadata(self):
        self.sign_in_student()
        for mission_id in extended_lab.MISSIONS:
            with self.subTest(mission=mission_id):
                resp = self.client.get('/api/modules/firewall/network-lab?mission=' + mission_id)
                self.assertEqual(resp.status_code, 200)
                data = resp.get_json()['data']
                self.assertEqual(data['id'], mission_id)
                self.assertEqual(len(data['missions']), 4)
                self.assertGreaterEqual(len(data['events']), 3)

    def test_execute_multiple_missions(self):
        self.sign_in_student()
        for mission_id, mission in extended_lab.MISSIONS.items():
            with self.subTest(mission=mission_id):
                resp = self.client.post('/api/modules/firewall/network-lab/run', json={
                    'mission_id': mission_id, 'policy': mission['starter_policy']})
                self.assertEqual(resp.status_code, 200)
                data = resp.get_json()['data']
                self.assertEqual(data['network_id'], mission_id)
                self.assertEqual(data['total'], len(mission['scenarios']))
                self.assertIn('metrics', data)
                self.assertIn('events', data)

    def test_probe_accepts_realistic_packet(self):
        self.sign_in_student()
        resp = self.client.post('/api/modules/firewall/network-lab/probe', json={
            'policy': extended_lab.MISSIONS['firma-v1']['starter_policy'],
            'packet': {'source': '10.10.20.20', 'destination': '10.10.40.20',
                       'protocol': 'TCP', 'destination_port': 5432}})
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.get_json()['data']['action'], 'ALLOW')

    def test_invalid_mission_and_packet(self):
        self.sign_in_student()
        self.assertEqual(self.client.get('/api/modules/firewall/network-lab?mission=wrong').status_code, 400)
        self.assertEqual(self.client.post('/api/modules/firewall/network-lab/run', json={
            'mission_id': 'wrong', 'policy': extended_lab.MISSIONS['firma-v1']['starter_policy']}).status_code, 400)
        self.assertEqual(self.client.post('/api/modules/firewall/network-lab/probe', json={
            'policy': extended_lab.MISSIONS['firma-v1']['starter_policy'],
            'packet': {'source': 'abc'}}).status_code, 400)


if __name__ == '__main__':
    unittest.main()
