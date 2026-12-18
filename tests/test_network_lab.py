"""Regresja laboratorium symulacji — uruchom: python -m unittest discover -s tests -p 'test_network_lab.py' -v."""

import copy
import unittest

from projekt_inzynierski.modules.firewall import network_lab
from projekt_inzynierski.modules.firewall.simulator import RuleValidationError


def secure_policy():
    policy = copy.deepcopy(network_lab.STARTER_POLICY)
    # Usuń otwartą regułę dostępu do bazy; węższy wyjątek zostaje.
    del policy['rules'][2]
    policy['rules'].append({
        'source': '10.10.10.0/24', 'destination': '203.0.113.80/32',
        'protocol': 'TCP', 'destination_port': 443, 'action': 'ALLOW',
    })
    return policy


class NetworkLabTests(unittest.TestCase):
    def test_manifest_has_unique_devices_and_scenarios(self):
        manifest = network_lab.manifest()
        ids = [device['id'] for device in manifest['devices']]
        self.assertEqual(len(ids), len(set(ids)))
        scenarios = manifest['scenarios']
        self.assertEqual(len(scenarios), 15)
        self.assertEqual(len({entry['id'] for entry in scenarios}), len(scenarios))
        self.assertTrue(all(entry['source'] in ids and entry['destination'] in ids for entry in scenarios))

    def test_manifest_is_deep_copy(self):
        original = network_lab.STARTER_POLICY['rules'][0]['source']
        altered = network_lab.manifest()
        altered['starter_policy']['rules'][0]['source'] = '127.0.0.0/8'
        self.assertEqual(network_lab.manifest()['starter_policy']['rules'][0]['source'], original)

    def test_starter_policy_has_intentional_defects(self):
        result = network_lab.run(network_lab.STARTER_POLICY)
        self.assertEqual(result['total'], 15)
        self.assertEqual(result['passed'], 11)
        self.assertTrue(any('przesłonięta' in f['message'] for f in result['findings']))
        self.assertTrue(any('dowolnego adresu' in f['message'] for f in result['findings']))

    def test_corrected_policy_passes_all_samples(self):
        result = network_lab.run(secure_policy())
        self.assertEqual(result['passed'], result['total'])
        self.assertEqual(result['score_percent'], 100)
        self.assertTrue(all(log['passed'] for log in result['logs']))
        self.assertEqual(len(result['findings']), 1)
        self.assertEqual(result['findings'][0]['severity'], 'info')

    def test_guest_db_blocked_and_app_db_open(self):
        logs = {item['id']: item for item in network_lab.run(secure_policy())['logs']}
        self.assertEqual(logs['guest-db']['action'], 'DENY')
        self.assertEqual(logs['internet-db']['action'], 'DENY')
        self.assertEqual(logs['app-db']['action'], 'ALLOW')

    def test_order_changes_decision(self):
        policy = secure_policy()
        policy['rules'].insert(0, {
            'source': '0.0.0.0/0', 'destination': '10.10.40.10/32',
            'protocol': 'TCP', 'destination_port': 443, 'action': 'DENY',
        })
        logs = {item['id']: item for item in network_lab.run(policy)['logs']}
        self.assertEqual(logs['staff-app']['action'], 'DENY')
        self.assertEqual(logs['staff-app']['matched_rule'], 1)

    def test_default_allow_is_not_secure(self):
        policy = {'default_action': 'ALLOW', 'rules': []}
        result = network_lab.run(policy)
        self.assertLess(result['passed'], result['total'])
        self.assertEqual({log['action'] for log in result['logs']}, {'ALLOW'})

    def test_invalid_cidr_rejected(self):
        policy = secure_policy()
        policy['rules'][0]['source'] = '10.10.10.5/24'
        with self.assertRaises(RuleValidationError):
            network_lab.run(policy)

    def test_invalid_port_rejected(self):
        policy = secure_policy()
        policy['rules'][0]['destination_port'] = '99999'
        with self.assertRaises(RuleValidationError):
            network_lab.run(policy)

    def test_too_many_rules_rejected(self):
        policy = secure_policy()
        policy['rules'] = policy['rules'] * 4
        with self.assertRaises(RuleValidationError):
            network_lab.run(policy)

    def test_invalid_policy_rejected(self):
        for invalid in [None, [], 'invalid']:
            with self.subTest(invalid=invalid), self.assertRaises(RuleValidationError):
                network_lab.run(invalid)


if __name__ == '__main__':
    unittest.main()
