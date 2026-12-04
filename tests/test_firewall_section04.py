"""Scenariusze behawioralne S04. Sprawdzają alternatywne rozwiązania i nadmierne wyjątki."""
import unittest
from projekt_inzynierski.core.module import Task
from projekt_inzynierski.modules.firewall.section04_tasks import TASKS_04, SECTION04_MODULE
from projekt_inzynierski.modules.firewall.simulator import RuleValidationError


def rule(source, destination, protocol, port, action):
    return {'source':source,'destination':destination,'protocol':protocol,
            'destination_port':port,'action':action}


def solution_e01():
    return {'rules': [rule('0.0.0.0/0', '192.168.10.50/32', 'ANY', None, 'DENY')]}


def solution_e02():
    return {'rules': [
        rule('10.10.5.0/24', '10.20.0.10/32', 'TCP', 443, 'ALLOW'),
        rule('10.10.0.0/16', '10.20.0.0/24', 'ANY', None, 'DENY'),
    ]}


def solution_e03():
    return {'rules': [
        rule('10.10.10.0/24','10.10.100.10/32','TCP',443,'ALLOW'),
        rule('10.10.10.0/24','10.10.100.53/32','UDP',53,'ALLOW'),
        rule('10.10.10.0/24','10.10.100.53/32','TCP',53,'ALLOW'),
    ]}


class FirewallSection04Tests(unittest.TestCase):
    def test_three_tasks_in_module(self):
        self.assertEqual(len(TASKS_04), 3)
        self.assertEqual(SECTION04_MODULE.total_points, 70)
        for task in TASKS_04.values():
            self.assertIsInstance(task, Task)

    def test_all_three_reference_solutions_pass(self):
        for identifier, payload in [('s04-e01', solution_e01()),
                                    ('s04-e02', solution_e02()), ('s04-e03', solution_e03())]:
            with self.subTest(identifier=identifier):
                evaluation = TASKS_04[identifier].evaluate(payload).as_dict()
                self.assertTrue(evaluation['passed'])
                self.assertEqual(evaluation['earned_points'], evaluation['max_points'])
                self.assertTrue(TASKS_04[identifier].submit(payload))

    def test_e01_denies_all_relevant_protocols(self):
        weak = {'rules': [rule('0.0.0.0/0', '192.168.10.50/32', 'TCP', 443, 'DENY')]}
        result = TASKS_04['s04-e01'].evaluate(weak).as_dict()
        self.assertFalse(result['passed'])
        self.assertLess(result['earned_points'], 15)

    def test_e01_rejects_overblocking(self):
        too_wide = {'rules': [rule('0.0.0.0/0', '192.168.10.0/24', 'ANY', None, 'DENY')]}
        result = TASKS_04['s04-e01'].evaluate(too_wide).as_dict()
        self.assertFalse(result['passed'])
        self.assertEqual(result['earned_points'], 10)

    def test_e02_broken_rule_order_is_detected(self):
        initial = {'rules': list(TASKS_04['s04-e02'].initial_rules)}
        result = TASKS_04['s04-e02'].evaluate(initial).as_dict()
        self.assertFalse(result['passed'])
        self.assertEqual(result['earned_points'], 15)

    def test_e02_wrong_broad_allow_fails_regression(self):
        wrong = {'rules': [rule('10.10.0.0/16', '10.20.0.0/24', 'ANY', None, 'ALLOW')]}
        result = TASKS_04['s04-e02'].evaluate(wrong).as_dict()
        self.assertLess(result['earned_points'], 20)

    def test_e02_alternative_equivalent_policy_passes(self):
        alternative = {'rules': [rule('10.10.5.0/24','10.20.0.10/32','TCP',443,'ALLOW')]}
        self.assertTrue(TASKS_04['s04-e02'].submit(alternative))

    def test_e03_broad_allow_is_rejected(self):
        wrong = {'rules': [rule('0.0.0.0/0','10.10.100.0/24','ANY',None,'ALLOW')]}
        result = TASKS_04['s04-e03'].evaluate(wrong).as_dict()
        self.assertFalse(result['passed'])
        self.assertLess(result['earned_points'], 35)

    def test_e03_missing_dns_tcp_reduces_points(self):
        incomplete = solution_e03()
        incomplete['rules'] = incomplete['rules'][:2]
        result = TASKS_04['s04-e03'].evaluate(incomplete).as_dict()
        self.assertEqual(result['earned_points'], 30)

    def test_e03_default_deny_without_any_rules_fails(self):
        result = TASKS_04['s04-e03'].evaluate({'rules': []}).as_dict()
        self.assertEqual(result['earned_points'], 20)
        self.assertFalse(result['passed'])

    def test_default_action_cannot_be_submitted_or_changed(self):
        with self.assertRaises(RuleValidationError):
            TASKS_04['s04-e03'].evaluate({'rules': [], 'default_action': 'ALLOW'})

    def test_missing_and_malformed_rules_are_rejected(self):
        for payload in ({}, {'rules': {}}, {'rules': [None]}):
            with self.subTest(payload=payload), self.assertRaises(RuleValidationError):
                TASKS_04['s04-e01'].evaluate(payload)

    def test_public_definitions_do_not_expose_probes(self):
        for task in TASKS_04.values():
            definition = task.public_definition()
            self.assertEqual(definition['editor_type'], 'firewall_rules')
            self.assertNotIn('criteria', str(definition))
            self.assertNotIn('probes', str(definition))
            self.assertEqual(definition['default_action'], task.default_action)

    def test_e01_can_use_2_rule_solution_with_same_behavior(self):
        policy = {'rules': [
            rule('0.0.0.0/0','192.168.10.50/32','TCP',None,'DENY'),
            rule('0.0.0.0/0','192.168.10.50/32','ANY',None,'DENY'),
        ]}
        self.assertTrue(TASKS_04['s04-e01'].submit(policy))

    def test_points_match_weights_for_all_tasks(self):
        for task in TASKS_04.values():
            result = task.evaluate({'rules': []}).as_dict()
            self.assertEqual(task.points, result['max_points'])
            self.assertEqual(sum(c['maximum'] for c in result['checks']), task.points)


if __name__ == '__main__':
    unittest.main()
