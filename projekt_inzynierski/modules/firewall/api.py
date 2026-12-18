"""Firewall curriculum API and local exercise preview.

Every response uses the agreed {"api_status": ..., "data": ...} envelope.
No database updates, no calls to real network devices.
"""

import binascii
from functools import wraps
from flask import current_app, jsonify, request

from projekt_inzynierski.core.util import user_id_by_token, user_info
from projekt_inzynierski.modules.firewall import FIREWALL_CURRICULUM
from projekt_inzynierski.modules.firewall.section01_content import SECTION_01_LESSONS
from projekt_inzynierski.modules.firewall.section01_tasks import TASKS, public_exercise
from projekt_inzynierski.modules.firewall.section02_content import SECTION_02_LESSONS
from projekt_inzynierski.modules.firewall.section02_tasks import TASKS_02, public_exercise_02
from projekt_inzynierski.modules.firewall.section03_content import SECTION_03_LESSONS
from projekt_inzynierski.modules.firewall.section03_tasks import TASKS_03, public_exercise_03
from projekt_inzynierski.modules.firewall.section04_content import SECTION_04_LESSONS
from projekt_inzynierski.modules.firewall.section05_content import SECTION_05_LESSONS
from projekt_inzynierski.modules.firewall.section05_tasks import TASKS_05, public_exercise_05
from projekt_inzynierski.modules.firewall.section06_content import SECTION_06_LESSONS
from projekt_inzynierski.modules.firewall.section06_tasks import TASKS_06, public_exercise_06
from projekt_inzynierski.modules.firewall.section04_tasks import TASKS_04
from projekt_inzynierski.modules.firewall.simulator import Packet, RuleValidationError
from projekt_inzynierski.modules.firewall.policy_audit import audit_policy
from projekt_inzynierski.modules.firewall import extended_lab


PUBLISHED_SECTION_IDS = frozenset({"s01", "s02", "s03", "s04", "s05", "s06"})
LESSONS = {
    **SECTION_01_LESSONS, **SECTION_02_LESSONS, **SECTION_03_LESSONS,
    **SECTION_04_LESSONS, **SECTION_05_LESSONS, **SECTION_06_LESSONS,
}
EXERCISES = {**TASKS, **TASKS_02, **TASKS_03, **TASKS_04, **TASKS_05, **TASKS_06}


def response_ok(data):
    return jsonify({"api_status": "OK", "data": data}), 200


def response_error(message, status):
    return jsonify({"api_status": "ERROR", "data": {"message": message}}), status


def administrator_required(func, *, student_ids=()):
    @wraps(func)
    def decorated(*args, **kwargs):
        token_text = request.cookies.get("auth_token")
        if not token_text:
            return response_error("Zaloguj się, aby wyświetlić ten zasób.", 401)

        db = current_app.db
        try:
            user_id = user_id_by_token(token_text.strip().encode("ascii"), db)
        except (UnicodeEncodeError, ValueError, binascii.Error):
            user_id = None

        if not user_id:
            return response_error("Sesja jest nieprawidłowa lub wygasła.", 401)

        user = user_info(user_id, db)
        perms = user.get("perms", 0) if user else 0
        resource_id = (
            kwargs.get("section_id")
            or kwargs.get("lesson_id")
            or kwargs.get("exercise_id")
        )

        if perms >= 2 or (perms == 1 and (student_ids is None or resource_id in student_ids)):
            return func(*args, **kwargs)

        return response_error("Brak uprawnień do tego zasobu.", 403)

    return decorated


def student_access(resource_ids):
    def decorate(func):
        return administrator_required(func, student_ids=resource_ids)

    return decorate


def register_firewall_api(app):
    """Register routes once in the local launcher; core.server stays untouched."""

    ready_ids = frozenset(EXERCISES)
    published_sections = tuple(
        section for section in FIREWALL_CURRICULUM.sections
        if section.id in PUBLISHED_SECTION_IDS
    )
    published_lessons = frozenset(
        lesson.id for section in published_sections for lesson in section.lessons
    ) & LESSONS.keys()
    published_exercises = frozenset(
        exercise.id for section in published_sections for exercise in section.exercises
    ) & ready_ids

    @app.get("/api/modules/firewall/network-lab")
    @student_access(None)
    def get_network_lab():
        try:
            return response_ok(extended_lab.manifest(request.args.get("mission")))
        except RuleValidationError as exc:
            return response_error(str(exc), 400)

    @app.post("/api/modules/firewall/network-lab/run")
    @student_access(None)
    def run_network_lab():
        if request.content_length is not None and request.content_length > 16384:
            return response_error("Konfiguracja jest za długa.", 413)
        if not request.is_json:
            return response_error("Wymagany jest dokument JSON.", 400)
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return response_error("Oczekiwano obiektu JSON.", 400)
        try:
            return response_ok(extended_lab.run(payload.get("policy"), payload.get("mission_id")))
        except RuleValidationError as exc:
            return response_error(str(exc), 400)

    @app.post("/api/modules/firewall/network-lab/probe")
    @student_access(None)
    def probe_network_lab():
        if request.content_length is not None and request.content_length > 16384:
            return response_error("Konfiguracja jest za długa.", 413)
        if not request.is_json:
            return response_error("Wymagany jest dokument JSON.", 400)
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return response_error("Oczekiwano obiektu JSON.", 400)
        try:
            return response_ok(extended_lab.probe(payload.get("policy"), payload.get("packet")))
        except RuleValidationError as exc:
            return response_error(str(exc), 400)

    def student_sections():
        curriculum = FIREWALL_CURRICULUM.to_dict(ready_ids=ready_ids)
        sections = [section for section in curriculum["sections"] if section["id"] in PUBLISHED_SECTION_IDS]
        for section in sections:
            for exercise in section["exercises"]:
                exercise.pop("success_criteria", None)
        return sections

    @app.get("/api/modules/firewall/curriculum")
    @administrator_required
    def get_firewall_curriculum():
        return response_ok(FIREWALL_CURRICULUM.to_dict(ready_ids=ready_ids))

    @app.get("/api/modules/firewall/sections")
    @student_access(None)
    def get_student_sections():
        return response_ok(student_sections())

    @app.get("/api/modules/firewall/sections/<section_id>")
    @student_access(PUBLISHED_SECTION_IDS)
    def get_firewall_section(section_id):
        section = next((item for item in student_sections() if item["id"] == section_id), None)
        if section is None:
            return response_error("Ta sekcja nie jest dostępna.", 404)
        return response_ok(section)

    @app.get("/api/modules/firewall/lessons/<lesson_id>")
    @student_access(published_lessons)
    def get_lesson(lesson_id):
        content = LESSONS.get(lesson_id)
        if content is None:
            return response_error("Ta lekcja nie ma jeszcze pełnej treści.", 404)
        return response_ok(content)

    @app.get("/api/modules/firewall/exercises/<exercise_id>")
    @student_access(published_exercises)
    def get_exercise(exercise_id):
        if exercise_id in TASKS:
            return response_ok(public_exercise(exercise_id))
        if exercise_id in TASKS_02:
            return response_ok(public_exercise_02(exercise_id))
        if exercise_id in TASKS_03:
            return response_ok(public_exercise_03(exercise_id))
        if exercise_id in TASKS_04:
            return response_ok(TASKS_04[exercise_id].public_definition())
        if exercise_id in TASKS_05:
            return response_ok(public_exercise_05(exercise_id))
        if exercise_id in TASKS_06:
            return response_ok(public_exercise_06(exercise_id))
        return response_error("To ćwiczenie nie jest jeszcze dostępne.", 404)

    @app.post("/api/modules/firewall/exercises/<exercise_id>/submit")
    @student_access(published_exercises)
    def submit_exercise(exercise_id):
        task = EXERCISES.get(exercise_id)
        if task is None:
            return response_error("To ćwiczenie nie jest jeszcze dostępne.", 404)
        if request.content_length is not None and request.content_length > 8192:
            return response_error("Odpowiedź jest za długa.", 413)
        if not request.is_json:
            return response_error("Odpowiedź musi być dokumentem JSON.", 400)
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return response_error("Wymagany jest obiekt JSON z odpowiedziami.", 400)
        # Do not log, persist, or reveal correct answer keys.
        try:
            return response_ok(task.evaluate(payload).as_dict())
        except RuleValidationError as exc:
            return response_error(str(exc), 400)

    @app.post("/api/modules/firewall/exercises/<exercise_id>/simulate")
    @student_access(published_exercises.intersection(TASKS_04))
    def simulate_firewall_packet(exercise_id):
        task = TASKS_04.get(exercise_id)
        if task is None:
            return response_error("Symulacja nie jest dostępna dla tego ćwiczenia.", 404)
        if request.content_length is not None and request.content_length > 8192:
            return response_error("Żądanie jest za długie.", 413)
        if not request.is_json:
            return response_error("Wymagany jest dokument JSON.", 400)
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return response_error("Oczekiwano obiektu JSON.", 400)
        try:
            policy = task.parse_policy(payload.get('policy'))
            traffic = Packet.parse(payload.get('packet'))
            return response_ok(policy.decide(traffic).as_dict())
        except RuleValidationError as exc:
            return response_error(str(exc), 400)

    @app.post("/api/modules/firewall/exercises/<exercise_id>/audit")
    @student_access(published_exercises.intersection(TASKS_04))
    def audit_firewall_policy(exercise_id):
        """Dodatkowy audyt zakresu reguł; NIE modyfikuje punktacji."""
        task = TASKS_04.get(exercise_id)
        if task is None:
            return response_error("Audyt nie jest dostępny dla tego ćwiczenia.", 404)
        if request.content_length is not None and request.content_length > 8192:
            return response_error("Żądanie jest za długie.", 413)
        if not request.is_json:
            return response_error("Wymagany jest dokument JSON.", 400)
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return response_error("Oczekiwano obiektu JSON.", 400)
        try:
            policy = task.parse_policy(payload)
            return response_ok(audit_policy(exercise_id, policy))
        except RuleValidationError as exc:
            return response_error(str(exc), 400)
