"""Regresje audytu bezstanowego modelu zapory IPv4."""
import unittest
import random
from unittest.mock import patch
from ipaddress import IPv4Address

from projekt_inzynierski.modules.firewall.policy_audit import (
    Region, audit_policy, compare_policies, inspect_rules, partition_decisions,
    reference_policy, subtract, subtract_covers,
)
from projekt_inzynierski.modules.firewall.simulator import FirewallPolicy, Packet


def rule(src, dst, proto, port, action):
    return {'source': src, 'destination': dst, 'protocol': proto,
            'destination_port': port, 'action': action}


def policy(rules, default='DENY'):
    return FirewallPolicy.parse(rules, default)


class FirewallPolicyAuditTests(unittest.TestCase):
    def test_subtraction_exact_area_and_disjoint(self):
        a = Region('TCP', 0, 7, 0, 7, 1, 10)
        b = Region('TCP', 2, 5, 3, 5, 4, 6)
        pieces = subtract(a, b)
        self.assertEqual(len(pieces), 6)
        size = lambda r: (r.source_to-r.source_from+1) * (r.destination_to-r.destination_from+1) * (r.port_to-r.port_from+1)
        self.assertEqual(sum(map(size,pieces)), size(a)-size(b))
        for i, piece in enumerate(pieces):
            self.assertIsNone(piece.intersect(b))
            for previous in pieces[:i]:
                self.assertIsNone(previous.intersect(piece))

    def test_non_intersection_and_full_subtraction(self):
        a = Region('TCP', 0, 2, 0, 2, 1, 2)
        self.assertEqual(subtract(a, Region('UDP', 0, 2, 0, 2, 1, 2)), [a])
        self.assertEqual(subtract(a, a), [])

    def test_shadowed_conflicting_action(self):
        p = policy([
            rule('0.0.0.0/0','10.20.0.0/24','ANY',None,'DENY'),
            rule('10.0.0.0/8','10.20.0.20/32','TCP',443,'ALLOW'),
        ])
        findings = inspect_rules(p)
        self.assertEqual(findings[1]['kind'],'shadowed')
        self.assertEqual(findings[1]['severity'],'warning')
        self.assertEqual(findings[1]['related_rules'],[1])

    def test_unreachable_by_union_of_prior_rules(self):
        p = policy([
            rule('10.0.0.0/25','10.20.0.10/32','TCP',443,'DENY'),
            rule('10.0.0.128/25','10.20.0.10/32','TCP',443,'DENY'),
            rule('10.0.0.0/24','10.20.0.10/32','TCP',443,'ALLOW'),
        ])
        self.assertEqual(inspect_rules(p)[2]['kind'], 'shadowed')

    def test_redundant_same_as_default(self):
        p = policy([rule('10.0.0.0/8', '10.20.0.0/24','TCP',443,'DENY')])
        self.assertEqual(inspect_rules(p)[0]['kind'], 'redundant')

    def test_rule_necessary_despite_default_equal(self):
        p = policy([
            rule('10.0.0.0/8','10.20.0.0/24','TCP',443,'DENY'),
            rule('0.0.0.0/0','10.20.0.0/24','ANY',None,'ALLOW'),
        ])
        self.assertEqual(inspect_rules(p)[0]['kind'], 'active')

    def test_rule_same_as_default_not_redundant_if_later_opposite(self):
        p = policy([
            rule('10.0.0.0/8','10.20.0.0/24','ANY',None,'DENY'),
            rule('0.0.0.0/0','10.20.0.0/24','ANY',None,'ALLOW'),
        ])
        self.assertEqual(inspect_rules(p)[0]['kind'], 'active')

    def test_reference_solutions_are_exactly_equivalent(self):
        for exercise_id in ('s04-e01','s04-e02','s04-e03'):
            with self.subTest(id=exercise_id):
                result = audit_policy(exercise_id, reference_policy(exercise_id))
                self.assertEqual(result['status'], 'ok')
                self.assertTrue(result['comparison']['equivalent'])
                self.assertEqual(result['comparison']['difference_regions'],0)

    def test_valid_alt_first_match_policy_remains_equivalent(self):
        p = policy([
            rule('0.0.0.0/0','192.168.10.50/32','TCP',None,'DENY'),
            rule('0.0.0.0/0','192.168.10.50/32','ANY',None,'DENY'),
        ],'ALLOW')
        self.assertTrue(audit_policy('s04-e01',p)['comparison']['equivalent'])
        self.assertEqual(inspect_rules(p)[0]['kind'],'redundant')

    def test_overbroad_allow_detected_even_outside_probes(self):
        p = policy([
            rule('0.0.0.0/0','10.10.100.10/32','TCP',443,'ALLOW'),
            rule('10.10.10.0/24','10.10.100.53/32','UDP',53,'ALLOW'),
            rule('10.10.10.0/24','10.10.100.53/32','TCP',53,'ALLOW'),
        ])
        result=audit_policy('s04-e03',p)
        self.assertEqual(result['status'],'issues')
        self.assertGreater(result['comparison']['unexpected_allow_regions'],0)
        self.assertTrue(any(x['kind']=='unexpected_allow' for x in result['comparison']['examples']))

    def test_missing_dns_tcp_detected(self):
        p = policy([
            rule('10.10.10.0/24','10.10.100.10/32','TCP',443,'ALLOW'),
            rule('10.10.10.0/24','10.10.100.53/32','UDP',53,'ALLOW'),
        ])
        result=audit_policy('s04-e03',p)
        self.assertGreater(result['comparison']['unexpected_deny_regions'],0)

    def test_exact_partition_matches_decide_on_boundary_and_random_packets(self):
        rng=random.Random(137)
        p=policy([
            rule('10.0.0.0/24','10.20.0.0/24','ANY',None,'DENY'),
            rule('10.0.1.0/24','10.20.0.10/32','UDP',53,'ALLOW'),
            rule('0.0.0.0/0','0.0.0.0/0','TCP',443,'ALLOW'),
        ],'DENY')
        cells=partition_decisions(p)
        choices_s=[int(IPv4Address(f'10.0.{i}.{n}')) for i in [0,1,2] for n in [0,1,127,254,255]]
        choices_d=[int(IPv4Address(f'10.20.0.{n}')) for n in [0,1,10,254,255]]
        for _ in range(500):
            s=rng.choice(choices_s); d=rng.choice(choices_d)
            proto=rng.choice(['TCP','UDP','ICMP']); port=None if proto=='ICMP' else rng.choice([1,22,53,80,443,65535])
            pkt=Packet(IPv4Address(s),IPv4Address(d),proto,port)
            found=[(action,rule_no) for cell,action,rule_no in cells if cell.protocol==proto and
                   cell.source_from<=s<=cell.source_to and cell.destination_from<=d<=cell.destination_to and
                   cell.port_from<=(port or 0)<=cell.port_to]
            self.assertEqual(len(found),1)
            self.assertEqual(found[0][0],p.decide(pkt).action)
            self.assertEqual(found[0][1],p.decide(pkt).matched_rule)

    def test_incomplete_analysis_never_returns_safe_conclusion(self):
        p = reference_policy('s04-e03')
        with patch('projekt_inzynierski.modules.firewall.policy_audit.MAX_FRAGMENTS', 1):
            result = audit_policy('s04-e03', p)
        self.assertEqual(result['status'], 'inconclusive')
        self.assertIsNone(result['comparison'])
        self.assertIn('niepełna', result['message'])

    def test_mismatch_example_is_a_real_counterexample(self):
        p = policy([rule('0.0.0.0/0', '10.10.100.10/32', 'TCP', 443, 'ALLOW')])
        result = audit_policy('s04-e03', p)
        example = result['comparison']['examples'][0]
        packet = Packet.parse(example['packet'])
        self.assertEqual(p.decide(packet).action, example['actual'])
        self.assertEqual(reference_policy('s04-e03').decide(packet).action, example['expected'])

    def test_narrow_overblock_detected_beyond_original_probes(self):
        p = policy([
            rule('0.0.0.0/0','192.168.10.0/24','ANY',None,'DENY'),
        ],'ALLOW')
        result=audit_policy('s04-e01',p)
        self.assertEqual(result['status'], 'issues')
        self.assertGreater(result['comparison']['unexpected_deny_regions'],0)

    def test_inspection_is_stable_and_does_not_change_policy(self):
        p=reference_policy('s04-e03')
        a=audit_policy('s04-e03',p)
        b=audit_policy('s04-e03',p)
        self.assertEqual(a,b)
        self.assertEqual(len(p.rules),3)


if __name__ == '__main__':
    unittest.main()
