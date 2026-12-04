"""Curriculum consistency tests; no Flask server or database required."""
from dataclasses import replace
import json
import unittest

from projekt_inzynierski.modules.firewall import FIREWALL_CURRICULUM
from projekt_inzynierski.modules.firewall.curriculum import Difficulty, ExerciseKind


class FirewallCurriculumTests(unittest.TestCase):
    def setUp(self):
        self.program = FIREWALL_CURRICULUM

    def test_curriculum_is_valid(self):
        self.program.validate()

    def test_contains_six_sections(self):
        self.assertEqual(len(self.program.sections), 6)

    def test_contains_eighteen_lesson_outlines(self):
        self.assertEqual(sum(len(s.lessons) for s in self.program.sections), 18)

    def test_contains_eighteen_exercise_specs(self):
        self.assertEqual(sum(len(s.exercises) for s in self.program.sections), 18)

    def test_each_section_has_three_difficulties(self):
        for section in self.program.sections:
            self.assertEqual({e.difficulty for e in section.exercises}, set(Difficulty))

    def test_each_lesson_has_learning_objectives(self):
        for section in self.program.sections:
            for lesson in section.lessons:
                self.assertGreaterEqual(len(lesson.objectives), 2)

    def test_each_exercise_has_acceptance_criteria(self):
        for section in self.program.sections:
            for exercise in section.exercises:
                self.assertGreaterEqual(len(exercise.success_criteria), 2)

    def test_all_exercise_kinds_are_supported(self):
        for section in self.program.sections:
            for exercise in section.exercises:
                self.assertIsInstance(exercise.kind, ExerciseKind)

    def test_json_is_serializable(self):
        encoded = json.dumps(self.program.to_dict(), ensure_ascii=False)
        self.assertIn("Konfiguracja", encoded)

    def test_api_representation_marks_implementations_as_planned(self):
        data = self.program.to_dict()
        self.assertTrue(all(ex["implementation_status"] == "planned"
                            for section in data["sections"] for ex in section["exercises"]))

    def test_duplicate_section_id_is_rejected(self):
        repeated = replace(self.program, sections=self.program.sections + (self.program.sections[0],))
        with self.assertRaisesRegex(ValueError, "duplicate section"):
            repeated.validate()

    def test_duplicate_exercise_id_is_rejected(self):
        section = self.program.sections[0]
        wrong_section = replace(section, exercises=section.exercises + (section.exercises[0],))
        wrong_program = replace(self.program, sections=(wrong_section,) + self.program.sections[1:])
        with self.assertRaisesRegex(ValueError, "duplicate exercise"):
            wrong_program.validate()

    def test_unknown_lesson_in_exercise_is_rejected(self):
        section = self.program.sections[0]
        invalid_exercise = replace(section.exercises[0], lesson_ids=("does-not-exist",))
        invalid_section = replace(section, exercises=(invalid_exercise,) + section.exercises[1:])
        invalid_program = replace(self.program, sections=(invalid_section,) + self.program.sections[1:])
        with self.assertRaisesRegex(ValueError, "unknown lesson"):
            invalid_program.validate()

    def test_future_lesson_prerequisite_is_rejected(self):
        section = self.program.sections[0]
        invalid_lesson = replace(section.lessons[0], prerequisites=(section.lessons[1].id,))
        invalid_section = replace(section, lessons=(invalid_lesson,) + section.lessons[1:])
        invalid_program = replace(self.program, sections=(invalid_section,) + self.program.sections[1:])
        with self.assertRaisesRegex(ValueError, "earlier known lessons"):
            invalid_program.validate()

    def test_section_missing_difficulty_is_rejected(self):
        section = self.program.sections[0]
        invalid_section = replace(section, exercises=section.exercises[:2])
        invalid_program = replace(self.program, sections=(invalid_section,) + self.program.sections[1:])
        with self.assertRaisesRegex(ValueError, "three difficulty"):
            invalid_program.validate()

    def test_missing_learning_objectives_is_rejected(self):
        section = self.program.sections[0]
        invalid_lesson = replace(section.lessons[0], objectives=())
        invalid_section = replace(section, lessons=(invalid_lesson,) + section.lessons[1:])
        invalid_program = replace(self.program, sections=(invalid_section,) + self.program.sections[1:])
        with self.assertRaisesRegex(ValueError, "missing teaching content"):
            invalid_program.validate()

    def test_missing_success_criteria_is_rejected(self):
        section = self.program.sections[0]
        invalid_exercise = replace(section.exercises[0], success_criteria=())
        invalid_section = replace(section, exercises=(invalid_exercise,) + section.exercises[1:])
        invalid_program = replace(self.program, sections=(invalid_section,) + self.program.sections[1:])
        with self.assertRaisesRegex(ValueError, "missing success criteria"):
            invalid_program.validate()

    def test_curriculum_is_immutable(self):
        with self.assertRaises((AttributeError, TypeError)):
            self.program.title = "Changed"


if __name__ == "__main__":
    unittest.main()
