"""Regresje czterech misji laboratorium sieciowego (bez ruchu w prawdziwej sieci)."""

import copy
import unittest

from projekt_inzynierski.modules.firewall import extended_lab
from projekt_inzynierski.modules.firewall.simulator import RuleValidationError


class ExtendedLabTests(unittest.TestCase):
    def test_four_missions_have_unique_ids(self):
        missions = extended_lab.MISSIONS
        self.assertEqual(len(missions), 4)
        for mission_id in missions:
            with self.subTest(mission=mission_id):
                manifest = extended_lab.manifest(mission_id)
                self.assertEqual(manifest['id'], mission_id)
                devices = {d['id'] for d in manifest['devices']}
                ids = [s['id'] for s in manifest['scenarios']]
                self.assertEqual(len(ids), len(set(ids)))
                self.assertTrue(all(s['source'] in devices and s['destination'] in devices for s in manifest['scenarios']))
                self.assertTrue(all(s['expected_action'] in ('ALLOW', 'DENY') for s in manifest['scenarios']))
                self.assertTrue(all(e['scenario_id'] in ids for e in manifest['events']))
                self.assertLessEqual(len(manifest['starter_policy']['rules']), 16)

    def test_mission_starting_policy_has_real_teaching_errors(self):
        for mission_id, definition in extended_lab.MISSIONS.items():
            with self.subTest(mission=mission_id):
                result = extended_lab.run(definition['starter_policy'], mission_id)
                self.assertGreater(result['passed'], 0)
                self.assertLess(result['passed'], result['total'])
                self.assertGreater(len(result['events']), 0)
                self.assertTrue(all('state' in item for item in result['events']))
                self.assertEqual(result['passed'] + result['metrics']['unwanted_allowed']
                                 + result['metrics']['required_blocked'], result['total'])

    def test_each_mission_can_reach_full_score_with_reference_policy(self):
        for mission_id, definition in extended_lab.MISSIONS.items():
            with self.subTest(mission=mission_id):
                result = extended_lab.run(definition['reference_policy'], mission_id)
                self.assertEqual(result['passed'], result['total'])
                self.assertTrue(all(item['passed'] for item in result['events']))
                self.assertEqual(sum(result['rule_usage'].values()),
                                 sum(log['matched_rule'] is not None for log in result['logs']))

    def test_legacy_first_mission_11_of_15(self):
        result = extended_lab.run(extended_lab.MISSIONS['firma-v1']['starter_policy'])
        self.assertEqual((result['passed'], result['total']), (11, 15))

    def test_manifest_is_deep_copied(self):
        first = extended_lab.manifest('dmz-v1')
        first['starter_policy']['rules'][0]['action'] = 'DENY'
        self.assertEqual(extended_lab.manifest('dmz-v1')['starter_policy']['rules'][0]['action'], 'ALLOW')

    def test_mission_isolation(self):
        policy = copy.deepcopy(extended_lab.MISSIONS['dmz-v1']['starter_policy'])
        result_dmz = extended_lab.run(policy, 'dmz-v1')
        result_firma = extended_lab.run(policy, 'firma-v1')
        self.assertNotEqual(result_dmz['total'], result_firma['total'])

    def test_service_mission_supports_udp_icmp(self):
        mission = extended_lab.manifest('services-v1')
        scenarios = mission['scenarios']
        self.assertTrue(any(s['protocol'] == 'UDP' for s in scenarios))
        self.assertTrue(any(s['protocol'] == 'ICMP' for s in scenarios))
        self.assertTrue(any(d['id'] == 'resolver' for d in mission['devices']))

    def test_probe_computes_python_decision(self):
        policy = extended_lab.MISSIONS['firma-v1']['starter_policy']
        result = extended_lab.probe(policy, {
            'source': '10.10.20.20', 'destination': '10.10.40.20',
            'protocol': 'TCP', 'destination_port': 5432,
        })
        self.assertEqual((result['action'], result['matched_rule']), ('ALLOW', 3))
        icmp = extended_lab.probe({'default_action':'DENY','rules':[]}, {
            'source':'10.10.20.20', 'destination':'10.10.40.20',
            'protocol':'ICMP', 'destination_port':None,
        })
        self.assertEqual(icmp['action'], 'DENY')

    def test_invalid_inputs_rejected(self):
        with self.assertRaises(RuleValidationError):
            extended_lab.manifest('unknown')
        with self.assertRaises(RuleValidationError):
            extended_lab.run({}, 'unknown')
        with self.assertRaises(RuleValidationError):
            extended_lab.probe({}, {})
        with self.assertRaises(RuleValidationError):
            extended_lab.probe({'default_action': 'ALLOW', 'rules': []}, {'source': 'invalid'})

    def test_event_states_match_selected_packets(self):
        for mission_id, definition in extended_lab.MISSIONS.items():
            result = extended_lab.run(definition['starter_policy'], mission_id)
            logs = {item['id']:item for item in result['logs']}
            for event in result['events']:
                self.assertEqual(event['passed'], logs[event['scenario_id']]['passed'])
                self.assertEqual(event['state'] in ('blocked', 'available'), event['passed'])


if __name__ == '__main__':
    unittest.main()
