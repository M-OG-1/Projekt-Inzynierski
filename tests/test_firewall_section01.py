"""Automatyczne testy merytoryczne zadań sekcji 1."""
import json
import unittest

from projekt_inzynierski.modules.firewall.section01_tasks import (
    TASKS, SECTION01_MODULE, public_exercise,
)
from projekt_inzynierski.modules.firewall.section01_content import SECTION_01_LESSONS
from projekt_inzynierski.core.module import Task


def correct_s01_e01():
    return {
        "network": "192.168.10.0/24",
        "mask": "255.255.255.0",
        "broadcast": "192.168.10.255",
        "classification": {
            "192.168.10.0": "network",
            "192.168.10.1": "host",
            "192.168.10.254": "host",
            "192.168.10.255": "broadcast",
            "192.168.11.20": "outside",
        }
    }


def correct_s01_e02():
    return {"paths": {"A": "local", "B": "gateway", "C": "gateway", "D": "local"}}


def correct_s01_e03():
    return {"zones": {
        "pracownicy": "10.42.0.0/26",
        "serwery": "10.42.0.64/27",
        "administracja": "10.42.0.96/28",
    }}


class Section01EducationTests(unittest.TestCase):
    def test_exactly_three_lessons_with_long_form_content(self):
        self.assertEqual(len(SECTION_01_LESSONS), 3)
        for lesson in SECTION_01_LESSONS.values():
            self.assertGreaterEqual(len(lesson['blocks']), 2)
            self.assertTrue(all(b['paragraphs'] and b.get('example') for b in lesson['blocks']))
            self.assertGreaterEqual(len(lesson['summary']), 3)
            self.assertGreaterEqual(len(lesson['references']), 2)
            json.dumps(lesson, ensure_ascii=False)

    def test_task_subclasses_fit_mikolaj_contract(self):
        self.assertEqual(len(TASKS), 3)
        self.assertTrue(all(isinstance(task, Task) for task in TASKS.values()))
        self.assertEqual(SECTION01_MODULE.total_points, 60)

    def test_three_exercises_are_json_serializable_and_hide_answers(self):
        for task_id, task in TASKS.items():
            item = public_exercise(task_id)
            self.assertEqual(item['max_points'], task.points)
            self.assertNotIn('answer', json.dumps(item, ensure_ascii=False).lower())
            self.assertGreaterEqual(len(item['fields']), 3)
            json.dumps(item)

    def test_e01_full_points(self):
        result = TASKS['s01-e01'].evaluate(correct_s01_e01()).as_dict()
        self.assertTrue(result['passed'])
        self.assertEqual((result['earned_points'], result['max_points']), (10, 10))
        self.assertTrue(TASKS['s01-e01'].submit(correct_s01_e01()))

    def test_e01_partial_points_and_diagnostics(self):
        answer = correct_s01_e01()
        answer['classification']['192.168.10.255'] = 'host'
        result = TASKS['s01-e01'].evaluate(answer).as_dict()
        self.assertFalse(result['passed'])
        self.assertEqual(result['earned_points'], 9)
        self.assertTrue(any(not x['passed'] and '192.168.10.255' in x['message'] for x in result['checks']))

    def test_e01_incorrect_network_and_bad_ip_strings(self):
        result = TASKS['s01-e01'].evaluate({
            'network': '192.168.10.25/24', 'mask': 'no', 'broadcast': '300.300.300.300', 'classification': []
        }).as_dict()
        self.assertFalse(result['passed'])
        self.assertEqual(result['earned_points'], 0)

    def test_e01_missing_data_does_not_crash(self):
        for payload in ({}, {'classification': None}, {'network': ['x']}, None, []):
            result = TASKS['s01-e01'].evaluate(payload).as_dict()
            self.assertEqual(result['earned_points'], 0)

    def test_e02_correct_all_scenarios(self):
        result = TASKS['s01-e02'].evaluate(correct_s01_e02()).as_dict()
        self.assertTrue(result['passed'])
        self.assertEqual(result['earned_points'], 20)

    def test_e02_partial_credit(self):
        answer = correct_s01_e02()
        answer['paths']['B'] = 'local'
        result = TASKS['s01-e02'].evaluate(answer).as_dict()
        self.assertEqual(result['earned_points'], 15)
        self.assertFalse(result['passed'])

    def test_e02_missing_data(self):
        self.assertEqual(TASKS['s01-e02'].evaluate({}).as_dict()['earned_points'], 0)

    def test_e03_valid_vlsm_plan(self):
        result = TASKS['s01-e03'].evaluate(correct_s01_e03()).as_dict()
        self.assertTrue(result['passed'])
        self.assertEqual(result['earned_points'], 30)

    def test_e03_alternate_valid_plan_is_accepted(self):
        alternate = {'zones': {
            'pracownicy': '10.42.0.128/26',
            'serwery': '10.42.0.0/27',
            'administracja': '10.42.0.32/28',
        }}
        self.assertTrue(TASKS['s01-e03'].submit(alternate))

    def test_e03_rejects_overlaps(self):
        answer = correct_s01_e03()
        answer['zones']['serwery'] = '10.42.0.0/27'
        result = TASKS['s01-e03'].evaluate(answer).as_dict()
        self.assertFalse(result['passed'])
        self.assertFalse(next(x for x in result['checks'] if x['id'] == 'no_overlap')['passed'])

    def test_e03_rejects_small_subnets(self):
        answer = correct_s01_e03()
        answer['zones']['pracownicy'] = '10.42.0.0/27'
        self.assertFalse(TASKS['s01-e03'].submit(answer))

    def test_e03_rejects_outside_pool(self):
        answer = correct_s01_e03()
        answer['zones']['serwery'] = '10.43.0.64/27'
        self.assertFalse(TASKS['s01-e03'].submit(answer))

    def test_e03_rejects_misaligned_network_and_invalid_ipv4(self):
        answer = correct_s01_e03()
        answer['zones']['serwery'] = '10.42.0.66/27'
        result = TASKS['s01-e03'].evaluate(answer).as_dict()
        self.assertFalse(result['passed'])
        self.assertFalse(next(x for x in result['checks'] if x['id'] == 'valid_serwery')['passed'])
        answer['zones']['serwery'] = 'abc/27'
        self.assertFalse(TASKS['s01-e03'].submit(answer))

    def test_e03_sad_cases(self):
        for payload in ({}, {'zones': []}, {'zones': {'pracownicy': '10.42.0.0/26'}}, None):
            self.assertFalse(TASKS['s01-e03'].evaluate(payload).as_dict()['passed'])

    def test_incomplete_answer_cannot_claim_full_points(self):
        for task in TASKS.values():
            result = task.evaluate({}).as_dict()
            self.assertFalse(result['passed'])
            self.assertEqual(result['earned_points'], 0)

    def test_all_awards_consistent_with_checks(self):
        for task in TASKS.values():
            result = task.evaluate({}).as_dict()
            self.assertEqual(result['max_points'], sum(item['maximum'] for item in result['checks']))
            self.assertEqual(result['earned_points'], sum(item['earned'] for item in result['checks']))


if __name__ == '__main__':
    unittest.main()
