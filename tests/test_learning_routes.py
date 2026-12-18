"""Sprawdza komplet 30 endpointów ćwiczeń w najnowszym kursie (bez bazy produkcyjnej)."""
import tempfile
import unittest
from local_firewall_server import create_app
from projekt_inzynierski.modules.security_training.content import EXERCISES
from projekt_inzynierski.modules.firewall.api import FIREWALL_CURRICULUM


class LearningRoutesTests(unittest.TestCase):
    def test_student_can_open_all_30_exercises(self):
        section_ids = {'s03', 's04', 's05', 's06'}
        curriculum = FIREWALL_CURRICULUM.to_dict()
        firewall_ids = [exercise['id'] for section in curriculum['sections'] if section['id'] in section_ids for exercise in section['exercises']]
        self.assertEqual(len(firewall_ids), 12)
        self.assertEqual(len(EXERCISES), 18)
        with tempfile.TemporaryDirectory() as directory:
            app = create_app(directory)
            app.testing = True
            client = app.test_client()
            try:
                self.assertEqual(client.post('/api/register',data={
                    'login':'student_thirty', 'password':'StrongPass_2026'}).status_code,201)
                self.assertEqual(client.post('/api/login',data={
                    'login':'student_thirty', 'password':'StrongPass_2026'}).status_code,200)
                for exercise_id in firewall_ids:
                    with self.subTest(id=exercise_id):
                        response = client.get('/api/modules/firewall/exercises/'+exercise_id)
                        self.assertEqual(response.status_code,200)
                        self.assertIn('data',response.get_json())
                for exercise_id in EXERCISES:
                    with self.subTest(id=exercise_id):
                        response = client.get('/api/modules/security-training/exercises/'+exercise_id)
                        self.assertEqual(response.status_code,200)
                        self.assertNotIn('correct', response.get_data(as_text=True))
            finally:
                app.db.close()


if __name__ == '__main__':
    unittest.main()
