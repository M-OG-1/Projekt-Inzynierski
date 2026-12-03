"""Typed curriculum model shared by educational content and future APIs.

This file intentionally has no dependencies on Flask, SQLite, or the simulator.
It describes WHAT is taught and assessed, not HOW packet filtering works.
"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
from typing import Any


class Difficulty(str, Enum):
    BASIC = "podstawowy"
    INTERMEDIATE = "sredni"
    ADVANCED = "zaawansowany"


class ExerciseKind(str, Enum):
    KNOWLEDGE = "wiedza"
    CONFIGURATION = "konfiguracja"
    DIAGNOSTICS = "diagnostyka"


@dataclass(frozen=True, slots=True)
class Lesson:
    id: str
    title: str
    overview: str
    objectives: tuple[str, ...]
    prerequisites: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True)
class ExerciseSpec:
    id: str
    title: str
    difficulty: Difficulty
    kind: ExerciseKind
    scenario: str
    lesson_ids: tuple[str, ...]
    success_criteria: tuple[str, ...]
    estimated_minutes: int
    # No evaluator has been implemented yet: these are teaching specifications.


@dataclass(frozen=True, slots=True)
class Section:
    id: str
    title: str
    learning_goal: str
    lessons: tuple[Lesson, ...]
    exercises: tuple[ExerciseSpec, ...]


@dataclass(frozen=True, slots=True)
class Curriculum:
    id: str
    title: str
    description: str
    sections: tuple[Section, ...]

    def validate(self) -> None:
        """Reject an inconsistent curriculum before it reaches users/API."""
        if not self.id.strip() or not self.title.strip() or not self.sections:
            raise ValueError("Program must have an ID, a title and sections")

        section_ids: set[str] = set()
        lesson_ids: set[str] = set()
        exercise_ids: set[str] = set()

        for section in self.sections:
            if not section.id.strip() or section.id in section_ids:
                raise ValueError(f"Missing or duplicate section ID: {section.id!r}")
            section_ids.add(section.id)
            if not section.title.strip() or not section.learning_goal.strip():
                raise ValueError(f"Section {section.id} must have a title and a learning goal")
            if not section.lessons or not section.exercises:
                raise ValueError(f"Section {section.id} must contain lessons and exercises")

            for lesson in section.lessons:
                if not lesson.id.strip() or lesson.id in lesson_ids:
                    raise ValueError(f"Missing or duplicate lesson ID: {lesson.id!r}")
                if not lesson.title.strip() or not lesson.overview.strip() or not lesson.objectives:
                    raise ValueError(f"Lesson {lesson.id} is missing teaching content")
                if any(not obj.strip() for obj in lesson.objectives):
                    raise ValueError(f"Lesson {lesson.id} has an empty learning objective")
                if len(set(lesson.prerequisites)) != len(lesson.prerequisites):
                    raise ValueError(f"Lesson {lesson.id} contains duplicate prerequisites")
                for prerequisite in lesson.prerequisites:
                    if prerequisite not in lesson_ids:
                        raise ValueError(
                            f"Lesson {lesson.id} must depend only on earlier known lessons: {prerequisite}"
                        )
                lesson_ids.add(lesson.id)

            difficulties: set[Difficulty] = set()
            for exercise in section.exercises:
                if not exercise.id.strip() or exercise.id in exercise_ids:
                    raise ValueError(f"Missing or duplicate exercise ID: {exercise.id!r}")
                exercise_ids.add(exercise.id)
                if not exercise.title.strip() or not exercise.scenario.strip():
                    raise ValueError(f"Exercise {exercise.id} needs a title and scenario")
                if not isinstance(exercise.difficulty, Difficulty):
                    raise ValueError(f"Exercise {exercise.id}: unsupported difficulty")
                if not isinstance(exercise.kind, ExerciseKind):
                    raise ValueError(f"Exercise {exercise.id}: unsupported exercise kind")
                if exercise.estimated_minutes <= 0:
                    raise ValueError(f"Exercise {exercise.id}: invalid estimated duration")
                if not exercise.lesson_ids or len(set(exercise.lesson_ids)) != len(exercise.lesson_ids):
                    raise ValueError(f"Exercise {exercise.id} needs unique lesson references")
                if not exercise.success_criteria or any(not item.strip() for item in exercise.success_criteria):
                    raise ValueError(f"Exercise {exercise.id}: missing success criteria")
                for lesson_id in exercise.lesson_ids:
                    if lesson_id not in lesson_ids:
                        raise ValueError(f"Exercise {exercise.id} references an unknown lesson: {lesson_id}")
                difficulties.add(exercise.difficulty)

            if difficulties != set(Difficulty):
                raise ValueError(f"Section {section.id} must include all three difficulty levels")

    def to_dict(self, ready_ids: frozenset[str] = frozenset()) -> dict[str, Any]:
        """Plain-JSON-ready representation for a future Flask API endpoint."""
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "sections": [
                {
                    "id": section.id,
                    "title": section.title,
                    "learning_goal": section.learning_goal,
                    "lessons": [
                        {
                            "id": lesson.id,
                            "title": lesson.title,
                            "overview": lesson.overview,
                            "objectives": list(lesson.objectives),
                            "prerequisites": list(lesson.prerequisites),
                        }
                        for lesson in section.lessons
                    ],
                    "exercises": [
                        {
                            "id": exercise.id,
                            "title": exercise.title,
                            "difficulty": exercise.difficulty.value,
                            "kind": exercise.kind.value,
                            "scenario": exercise.scenario,
                            "lesson_ids": list(exercise.lesson_ids),
                            "success_criteria": list(exercise.success_criteria),
                            "estimated_minutes": exercise.estimated_minutes,
                            "implementation_status": "ready" if exercise.id in ready_ids else "planned",
                        }
                        for exercise in section.exercises
                    ],
                }
                for section in self.sections
            ],
        }
