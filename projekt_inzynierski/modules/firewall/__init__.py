"""Firewall educational content and (later) the firewall simulator."""
from .catalog import FIREWALL_CURRICULUM
from .curriculum import Curriculum, Difficulty, ExerciseKind, ExerciseSpec, Lesson, Section

__all__ = [
    "FIREWALL_CURRICULUM", "Curriculum", "Difficulty", "ExerciseKind",
    "ExerciseSpec", "Lesson", "Section",
]
