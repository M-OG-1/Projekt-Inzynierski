"""Deterministyczne testy symulatora IPv4, first-match i walidacji danych."""
import unittest

from projekt_inzynierski.modules.firewall.simulator import (
    FirewallPolicy, Packet, RuleValidationError, packet,
)


def rule(source='0.0.0.0/0', destination='10.1.1.10/32', protocol='TCP', port=443, action='ALLOW'):
    return {'source': source, 'destination': destination, 'protocol': protocol,
            'destination_port': port, 'action': action}


class FirewallSimulatorTests(unittest.TestCase):
    def test_default_deny_when_no_matching_rules(self):
        policy = FirewallPolicy.parse([], 'DENY')
        decision = policy.decide(packet('10.1.1.1', '10.1.1.10', 'TCP', 443))
        self.assertEqual((decision.action, decision.matched_rule), ('DENY', None))

    def test_default_allow_when_no_matching_rules(self):
        self.assertEqual(FirewallPolicy.parse([], 'ALLOW').decide(
            packet('10.1.1.1', '10.1.1.10', 'TCP', 443)).action, 'ALLOW')

    def test_first_matching_rule_takes_precedence(self):
        broad = rule(destination='10.1.1.0/24', protocol='ANY', port=None, action='DENY')
        narrow = rule(destination='10.1.1.10/32')
        traffic = packet('10.1.1.1', '10.1.1.10', 'TCP', 443)
        self.assertEqual(FirewallPolicy.parse([broad, narrow], 'DENY').decide(traffic).action, 'DENY')
        self.assertEqual(FirewallPolicy.parse([narrow, broad], 'DENY').decide(traffic).matched_rule, 1)
        self.assertEqual(FirewallPolicy.parse([narrow, broad], 'DENY').decide(traffic).action, 'ALLOW')

    def test_both_source_and_destination_are_filtered(self):
        limited = rule(source='10.5.0.0/24')
        policy = FirewallPolicy.parse([limited], 'DENY')
        self.assertEqual(policy.decide(packet('10.5.0.55', '10.1.1.10', 'TCP', 443)).action, 'ALLOW')
        self.assertEqual(policy.decide(packet('10.6.0.55', '10.1.1.10', 'TCP', 443)).action, 'DENY')
        self.assertEqual(policy.decide(packet('10.5.0.55', '10.1.1.11', 'TCP', 443)).action, 'DENY')

    def test_protocol_and_port_must_match(self):
        policy = FirewallPolicy.parse([rule()], 'DENY')
        self.assertEqual(policy.decide(packet('10.1.1.1', '10.1.1.10', 'UDP', 443)).action, 'DENY')
        self.assertEqual(policy.decide(packet('10.1.1.1', '10.1.1.10', 'TCP', 80)).action, 'DENY')

    def test_any_protocol_matches_udp_tcp_icmp(self):
        policy = FirewallPolicy.parse([rule(protocol='ANY', port=None, action='DENY')], 'ALLOW')
        for proto, port in [('TCP', 443), ('UDP', 53), ('ICMP', None)]:
            with self.subTest(protocol=proto):
                self.assertEqual(policy.decide(packet('10.1.1.1', '10.1.1.10', proto, port)).action, 'DENY')

    def test_any_port_in_tcp_rule(self):
        policy = FirewallPolicy.parse([rule(port=None, action='DENY')], 'ALLOW')
        self.assertEqual(policy.decide(packet('10.1.1.1', '10.1.1.10', 'TCP', 22)).action, 'DENY')
        self.assertEqual(policy.decide(packet('10.1.1.1', '10.1.1.10', 'UDP', 22)).action, 'ALLOW')

    def test_rule_uses_strict_cidr_and_does_not_assume_32(self):
        for value in ('10.1.1.10', '10.1.1.15/24', 'not-an-ip', '2001:db8::/32'):
            with self.subTest(value=value), self.assertRaises(RuleValidationError):
                FirewallPolicy.parse([rule(destination=value)], 'DENY')

    def test_0_0_0_0_0_matches_all_sources(self):
        policy = FirewallPolicy.parse([rule(source='0.0.0.0/0')], 'DENY')
        self.assertEqual(policy.decide(packet('192.0.2.100', '10.1.1.10', 'TCP', 443)).action, 'ALLOW')

    def test_ports_validate_range_not_bool_and_empty_accepted(self):
        for value in (-1, 0, 65536, True, 3.14, 'abc', '1e3'):
            with self.subTest(port=value), self.assertRaises(RuleValidationError):
                FirewallPolicy.parse([rule(port=value)], 'DENY')
        self.assertIsNone(FirewallPolicy.parse([rule(port='')], 'DENY').rules[0].destination_port)
        self.assertEqual(FirewallPolicy.parse([rule(port='443')], 'DENY').rules[0].destination_port, 443)

    def test_icmp_and_any_cannot_have_ports(self):
        for protocol in ('ICMP', 'ANY'):
            with self.subTest(protocol=protocol), self.assertRaises(RuleValidationError):
                FirewallPolicy.parse([rule(protocol=protocol, port=22)], 'DENY')

    def test_icmp_packet_cannot_have_port(self):
        with self.assertRaises(RuleValidationError):
            Packet.parse({'source':'10.0.0.1','destination':'10.0.0.2','protocol':'ICMP','destination_port':123})

    def test_tcp_packet_requires_port(self):
        with self.assertRaises(RuleValidationError):
            packet('10.0.0.1','10.0.0.2','TCP')

    def test_ipv6_rejected(self):
        with self.assertRaises(RuleValidationError):
            packet('2001:db8::1','10.0.0.2','TCP',443)

    def test_bad_rule_list_and_limit(self):
        with self.assertRaises(RuleValidationError):
            FirewallPolicy.parse({}, 'DENY')
        with self.assertRaises(RuleValidationError):
            FirewallPolicy.parse([rule()] * 17, 'DENY')

    def test_action_and_protocol_are_uppercase_normalized(self):
        policy = FirewallPolicy.parse([rule(protocol='tcp', action='allow')], 'deny')
        self.assertEqual(policy.decide(packet('10.0.0.1','10.1.1.10','tcp',443)).action, 'ALLOW')

    def test_first_match_explanation_exposes_rule_number(self):
        decision = FirewallPolicy.parse([rule()], 'DENY').decide(packet('10.0.0.1','10.1.1.10','TCP',443))
        self.assertIn('regułę 1', decision.explanation)
        self.assertEqual(decision.as_dict()['matched_rule'], 1)


if __name__ == '__main__':
    unittest.main()
