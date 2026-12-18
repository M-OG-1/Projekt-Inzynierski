"""Regresje dydaktyczne: kontrola spójności treści i odpowiedzi, bez Flask/SQLite."""
import unittest
from pathlib import Path
from projekt_inzynierski.modules.firewall import FIREWALL_CURRICULUM
from projekt_inzynierski.modules.security_training.content import EXERCISES, evaluate, get_public

ROOT = Path(__file__).resolve().parents[1]

class PedagogyConsistencyTests(unittest.TestCase):
    def test_thirty_exercises_remain_available(self):
        firewall = [e for s in FIREWALL_CURRICULUM.sections if s.id in {"s03", "s04", "s05", "s06"} for e in s.exercises]
        self.assertEqual(len(firewall), 12)
        self.assertEqual(len(EXERCISES), 18)
        self.assertEqual(len({e.id for e in firewall} | set(EXERCISES)), 30)
        for task in firewall:
            with self.subTest(id=task.id):
                self.assertTrue(task.lesson_ids)
                self.assertTrue(task.success_criteria)

    def test_https_task_links_stateful_firewall_theory(self):
        section = next(s for s in FIREWALL_CURRICULUM.sections if s.id == "s03")
        exercise = next(e for e in section.exercises if e.id == "s03-e02")
        self.assertEqual(exercise.lesson_ids, ("s03-l01", "s03-l02", "s03-l03"))

    def test_topology_resilience_not_confused_with_documentation(self):
        question = next(q for q in EXERCISES["foundation-01-02"]["questions"] if q["id"] == "c3")
        self.assertEqual(question["correct"], [0, 1])
        self.assertIn("dokumentacja", question["options"][3].lower())

    def test_tcp_connections_are_explained_in_lesson(self):
        lesson = (ROOT / "frontend/src/modules/01-podstawy-sieci/teoria.js").read_text(encoding="utf-8")
        self.assertIn("portów źródłowych", lesson)
        self.assertIn("51001", lesson)
        self.assertIn("51002", lesson)

    def test_correct_answers_give_full_points_without_leaking_keys(self):
        for id, exercise in EXERCISES.items():
            with self.subTest(id=id):
                answers = {q["id"]: q["correct"] for q in exercise["questions"]}
                result = evaluate(id, answers)
                self.assertEqual(result["score"], 100)
                self.assertTrue(result["passed"])
                for public in get_public(id)["questions"]:
                    self.assertNotIn("correct", public)
                    self.assertNotIn("explanation", public)

if __name__ == "__main__":
    unittest.main()
