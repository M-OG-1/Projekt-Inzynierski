"""Regresje walidacji notacji CIDR i zgodności opisu ćwiczenia VLSM."""
import unittest
from projekt_inzynierski.modules.firewall import FIREWALL_CURRICULUM
from projekt_inzynierski.modules.firewall.section01_tasks import TASKS, network, public_exercise


class CidrRegressionTests(unittest.TestCase):
    def test_explicit_cidr_required(self):
        for malformed in ("127.0.0.1", "10.42.0.0", "10.42.0.0/26/26", "10.42.0.0/255.255.255.192", "not an ip"):
            with self.subTest(malformed=malformed):
                self.assertIsNone(network(malformed))

    def test_correct_network_and_whitespace_accepted(self):
        self.assertEqual(str(network(" 10.42.0.64/27 ")), "10.42.0.64/27")

    def test_non_network_host_bits_rejected(self):
        self.assertIsNone(network("10.42.0.65/27"))

    def test_unprefixed_loopback_address_gets_no_format_points(self):
        result = TASKS["s01-e03"].evaluate({
            "zones": {"pracownicy": "127.0.0.1", "serwery": "127.0.0.1", "administracja": "127.0.0.1"}
        }).as_dict()
        self.assertEqual(result["earned_points"], 0)
        self.assertFalse(result["passed"])
        self.assertTrue(all(not c["passed"] for c in result["checks"]))

    def test_existing_valid_vlsm_still_gets_full_points(self):
        result = TASKS["s01-e03"].evaluate({"zones": {
            "pracownicy": "10.42.0.0/26",
            "serwery": "10.42.0.64/27",
            "administracja": "10.42.0.96/28",
        }}).as_dict()
        self.assertEqual((result["earned_points"], result["max_points"]), (30, 30))
        self.assertTrue(result["passed"])

    def test_alternative_valid_vlsm_remains_accepted(self):
        self.assertTrue(TASKS["s01-e03"].submit({"zones": {
            "pracownicy": "10.42.0.128/26",
            "serwery": "10.42.0.0/27",
            "administracja": "10.42.0.32/28",
        }}))

    def test_exercise_description_matches_actual_fields_and_checks(self):
        section = next(s for s in FIREWALL_CURRICULUM.sections if s.id == "s01")
        spec = next(e for e in section.exercises if e.id == "s01-e03")
        self.assertIn("administracji", spec.scenario)
        self.assertNotIn("gości", spec.scenario)
        self.assertTrue(any("CIDR" in c for c in spec.success_criteria))
        self.assertTrue(any("nie nakładają się" in c for c in spec.success_criteria))
        self.assertFalse(any("kierunki komunikacji" in c for c in spec.success_criteria))
        public = public_exercise("s01-e03")
        self.assertEqual([x["key"] for x in public["fields"]], [
            "zones.pracownicy", "zones.serwery", "zones.administracja"
        ])


if __name__ == "__main__":
    unittest.main()
