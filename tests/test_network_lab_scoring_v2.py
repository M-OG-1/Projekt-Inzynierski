"""Regresje scoringu v2 — chronią przed pozornym wynikiem 100%.

Używamy wyłącznie fikcyjnych adresów dokumentacyjnych i wirtualnego modelu IPv4.
"""

import copy
import unittest
from unittest.mock import patch

from projekt_inzynierski.modules.firewall import extended_lab
from projekt_inzynierski.modules.firewall.policy_audit import AuditComplexityLimit


EXTRA_GUEST_TO_DB = {
    'source': '10.10.20.21/32', 'destination': '10.10.40.20/32',
    'protocol': 'TCP', 'destination_port': 5432, 'action': 'ALLOW',
}


class MissionScoringV2Tests(unittest.TestCase):
    def test_reference_policies_pass_every_mission(self):
        for mission_id, definition in extended_lab.MISSIONS.items():
            with self.subTest(mission=mission_id):
                result = extended_lab.run(definition['reference_policy'], mission_id)
                self.assertEqual(result['passed'], result['total'])
                self.assertTrue(result['mission_passed'])
                self.assertEqual(result['evaluation_status'], 'passed')
                self.assertEqual(result['audit']['status'], 'passed')
                self.assertTrue(result['audit']['comparison']['equivalent'])

    def test_extra_untested_guest_is_detected_in_all_missions(self):
        for mission_id, definition in extended_lab.MISSIONS.items():
            with self.subTest(mission=mission_id):
                policy = copy.deepcopy(definition['reference_policy'])
                policy['rules'].insert(0, EXTRA_GUEST_TO_DB.copy())
                result = extended_lab.run(policy, mission_id)
                self.assertEqual(result['passed'], result['total'])
                self.assertEqual(result['score_percent'], 100)
                self.assertFalse(result['mission_passed'])
                self.assertEqual(result['audit']['status'], 'issues')
                counterexamples = result['audit']['comparison']['examples']
                self.assertTrue(any(x['kind'] == 'unexpected_allow' for x in counterexamples))
                for example in counterexamples:
                    p = example['packet']
                    checked = extended_lab.probe(policy, p)
                    self.assertEqual(checked['action'], example['actual'])

    def test_needed_service_blocked_outside_samples_is_detected(self):
        for mission_id, definition in extended_lab.MISSIONS.items():
            with self.subTest(mission=mission_id):
                policy = copy.deepcopy(definition['reference_policy'])
                # Blokada pojedynczego, dotąd nietestowanego adresu publicznego.
                policy['rules'].insert(0, {
                    'source': '198.51.100.21/32', 'destination': '10.10.30.10/32',
                    'protocol': 'TCP', 'destination_port': 443, 'action': 'DENY',
                })
                result = extended_lab.run(policy, mission_id)
                self.assertEqual(result['passed'], result['total'])
                self.assertFalse(result['mission_passed'])
                self.assertGreater(result['audit']['comparison']['unexpected_deny_regions'], 0)

    def test_deny_all_catchall_does_not_bypass_required_default_deny(self):
        policy = copy.deepcopy(extended_lab.MISSIONS['services-v1']['reference_policy'])
        policy['default_action'] = 'ALLOW'
        policy['rules'].append({
            'source': '0.0.0.0/0', 'destination': '0.0.0.0/0',
            'protocol': 'ANY', 'destination_port': None, 'action': 'DENY',
        })
        result = extended_lab.run(policy, 'services-v1')
        self.assertEqual(result['passed'], result['total'])
        self.assertEqual(result['audit']['status'], 'passed')  # semantycznie identyczne
        self.assertFalse(result['mission_passed'])
        self.assertEqual(result['evaluation_status'], 'failed')
        self.assertEqual(len(result['mission_checks']), 1)
        self.assertFalse(result['mission_checks'][0]['passed'])

    def test_semantically_equivalent_rule_split_is_accepted(self):
        mission = extended_lab.MISSIONS['firma-v1']
        policy = copy.deepcopy(mission['reference_policy'])
        original = policy['rules'].pop(0)
        policy['rules'][:0] = [{**original, 'source': '0.0.0.0/1'},
                              {**original, 'source': '128.0.0.0/1'}]
        result = extended_lab.run(policy, 'firma-v1')
        self.assertTrue(result['mission_passed'])

    def test_audit_limit_cannot_award_pass(self):
        mission = extended_lab.MISSIONS['firma-v1']
        with patch.object(extended_lab, 'compare_policies', side_effect=AuditComplexityLimit('test')):
            result = extended_lab.run(mission['reference_policy'], 'firma-v1')
        self.assertEqual(result['passed'], result['total'])
        self.assertEqual(result['audit']['status'], 'inconclusive')
        self.assertFalse(result['mission_passed'])
        self.assertEqual(result['evaluation_status'], 'inconclusive')

    def test_mission_starting_policies_not_passed(self):
        for mission_id, definition in extended_lab.MISSIONS.items():
            result = extended_lab.run(definition['starter_policy'], mission_id)
            self.assertFalse(result['mission_passed'])


if __name__ == '__main__':
    unittest.main()
