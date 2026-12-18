"""Kontrola nowo dodanych ćwiczeń dopasowanych do aktualnej teorii modułów 01–03."""
import tempfile
import unittest
from local_firewall_server import create_app
from projekt_inzynierski.modules.security_training.content import EXERCISES, evaluate, get_public


FOUNDATIONS = {k: v for k, v in EXERCISES.items() if k.startswith('foundation-')}


class FoundationTrainingTests(unittest.TestCase):
    def test_twelve_exercises_cover_all_lessons(self):
        self.assertEqual(len(FOUNDATIONS), 12)
        self.assertEqual(sum(k.startswith('foundation-01-') for k in FOUNDATIONS), 4)
        self.assertEqual(sum(k.startswith('foundation-02-') for k in FOUNDATIONS), 5)
        self.assertEqual(sum(k.startswith('foundation-03-') for k in FOUNDATIONS), 3)

    def test_public_definitions_do_not_contain_answer_keys(self):
        for eid in FOUNDATIONS:
            with self.subTest(id=eid):
                content = get_public(eid)
                self.assertEqual(len(content['questions']), 4)
                self.assertEqual(sum(q['weight'] for q in content['questions']), 100)
                for question in content['questions']:
                    self.assertNotIn('correct', question)
                    self.assertNotIn('explanation', question)

    def test_full_and_partial_evaluation(self):
        for eid, task in FOUNDATIONS.items():
            with self.subTest(id=eid):
                good = {q['id']: q['correct'] for q in task['questions']}
                result = evaluate(eid, good)
                self.assertEqual((result['score'], result['max_score']), (100, 100))
                self.assertTrue(result['passed'])
                self.assertEqual(evaluate(eid, {})['score'], 0)

    def test_api_authorization_and_scoring(self):
        with tempfile.TemporaryDirectory() as directory:
            app = create_app(directory)
            app.testing = True
            client = app.test_client()
            try:
                url = '/api/modules/security-training/exercises/foundation-03-03'
                self.assertEqual(client.get(url).status_code, 401)
                self.assertEqual(client.post('/api/register', data={
                    'login':'foundation_user', 'password':'StrongPass_2026'}).status_code, 201)
                self.assertEqual(client.post('/api/login', data={
                    'login':'foundation_user', 'password':'StrongPass_2026'}).status_code, 200)
                for eid, task in FOUNDATIONS.items():
                    with self.subTest(exercise=eid):
                        target = '/api/modules/security-training/exercises/' + eid
                        response = client.get(target)
                        self.assertEqual(response.status_code, 200)
                        self.assertNotIn('correct', response.get_data(as_text=True))
                        answer = {q['id']:q['correct'] for q in task['questions']}
                        result = client.post(target + '/submit', json={'answers': answer})
                        self.assertEqual(result.status_code, 200)
                        self.assertEqual(result.get_json()['data']['score'], 100)
            finally:
                app.db.close()


if __name__ == '__main__':
    unittest.main()
