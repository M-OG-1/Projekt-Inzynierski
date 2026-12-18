"""Tests for the two new educational modules and their grading API."""
import tempfile
import unittest
from local_firewall_server import create_app
from projekt_inzynierski.modules.security_training.content import EXERCISES, evaluate, get_public


class SecurityTrainingUnitTests(unittest.TestCase):
    def test_six_exercises_five_criteria_each(self):
        self.assertEqual(len(EXERCISES), 6)
        self.assertEqual(sum(len(x['questions']) for x in EXERCISES.values()), 30)
        self.assertEqual({e['difficulty'] for e in EXERCISES.values()}, {'podstawowy','sredni','zaawansowany'})
        for task in EXERCISES.values():
            with self.subTest(id=task['id']):
                self.assertEqual(sum(q['weight'] for q in task['questions']), 100)
                self.assertEqual(len(set(q['id'] for q in task['questions'])), len(task['questions']))

    def test_public_does_not_expose_keys(self):
        for eid in EXERCISES:
            public = get_public(eid)
            self.assertNotIn('correct', str(public))
            self.assertNotIn('explanation', str(public))
            for question in public['questions']:
                self.assertNotIn('correct', question)
                self.assertNotIn('explanation', question)

    def test_all_exercises_solvable_for_100(self):
        for eid, task in EXERCISES.items():
            with self.subTest(id=eid):
                responses = {q['id']: q['correct'] for q in task['questions']}
                result = evaluate(eid, responses)
                self.assertEqual(result['score'], 100)
                self.assertTrue(result['passed'])
                self.assertTrue(all(x['correct'] for x in result['criteria']))

    def test_empty_answers_score_zero(self):
        for eid in EXERCISES:
            with self.subTest(id=eid):
                result = evaluate(eid, {})
                self.assertEqual(result['score'], 0)
                self.assertFalse(result['passed'])

    def test_partial_score_for_multiple_and_order(self):
        task = EXERCISES['secure-07-01']
        multiple = next(q for q in task['questions'] if q['type'] == 'multiple')
        order = next(q for q in task['questions'] if q['type'] == 'order')
        result = evaluate(task['id'], {
            multiple['id']: multiple['correct'][:1],
            order['id']: order['correct'][:-2] + order['correct'][-2:][::-1],
        })
        self.assertGreater(result['score'], 0)
        self.assertLess(result['score'], 40)
        self.assertFalse(result['passed'])

    def test_wrong_and_malformed_inputs_are_not_accepted_as_correct(self):
        task = EXERCISES['incident-09-01']
        q = task['questions'][0]
        wrong = evaluate(task['id'], {q['id']: True})
        self.assertEqual(wrong['score'], 0)
        self.assertRaises(ValueError, evaluate, task['id'], [])


class SecurityTrainingApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.app = create_app(self.temp.name)
        self.app.testing = True
        self.client = self.app.test_client()

    def tearDown(self):
        self.app.db.close()
        self.temp.cleanup()

    def login(self):
        self.assertEqual(self.client.post('/api/register', data={
            'login':'training_user','password':'StrongPass_2026'}).status_code,201)
        self.assertEqual(self.client.post('/api/login', data={
            'login':'training_user','password':'StrongPass_2026'}).status_code,200)

    def test_unauthenticated_blocked(self):
        self.assertEqual(self.client.get('/api/modules/security-training/exercises/secure-07-01').status_code,401)
        self.assertEqual(self.client.post('/api/modules/security-training/exercises/incident-09-01/submit', json={'answers':{}}).status_code,401)

    def test_all_exercises_available_to_student(self):
        self.login()
        for eid in EXERCISES:
            with self.subTest(id=eid):
                r = self.client.get('/api/modules/security-training/exercises/'+eid)
                self.assertEqual(r.status_code,200)
                data=r.get_json()['data']
                self.assertEqual(len(data['questions']),5)
                self.assertNotIn('correct', r.get_data(as_text=True))

    def test_score_is_calculated_on_server(self):
        self.login()
        for eid, task in EXERCISES.items():
            with self.subTest(id=eid):
                solution={q['id']:q['correct'] for q in task['questions']}
                r=self.client.post('/api/modules/security-training/exercises/'+eid+'/submit',json={'answers':solution})
                self.assertEqual(r.status_code,200)
                self.assertEqual(r.get_json()['data']['score'],100)
                self.assertTrue(r.get_json()['data']['passed'])

    def test_invalid_requests(self):
        self.login()
        base='/api/modules/security-training/exercises/secure-07-01'
        self.assertEqual(self.client.get('/api/modules/security-training/exercises/does-not-exist').status_code,403)
        self.assertEqual(self.client.post(base+'/submit',json={}).status_code,400)
        self.assertEqual(self.client.post(base+'/submit',json={'answers':[]}).status_code,400)
        self.assertEqual(self.client.post(base+'/submit',data='{}',content_type='text/plain').status_code,400)
        self.assertEqual(self.client.post(base+'/submit',data='{'+' '*9000+'}',content_type='application/json').status_code,413)


if __name__ == '__main__':
    unittest.main()
