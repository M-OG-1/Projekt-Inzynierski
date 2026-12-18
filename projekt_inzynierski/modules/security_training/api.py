"""Authenticated student API for education modules 07 and 09."""
from flask import request
from projekt_inzynierski.modules.firewall.api import response_ok, response_error, student_access
from .content import EXERCISES, evaluate, get_public


def register_security_training_api(app):
    @app.get('/api/modules/security-training/exercises/<exercise_id>')
    @student_access(EXERCISES.keys())
    def get_security_training_exercise(exercise_id):
        return response_ok(get_public(exercise_id))

    @app.post('/api/modules/security-training/exercises/<exercise_id>/submit')
    @student_access(EXERCISES.keys())
    def submit_security_training_exercise(exercise_id):
        if request.content_length is not None and request.content_length > 8192:
            return response_error('Przesłane odpowiedzi są zbyt długie.', 413)
        if not request.is_json:
            return response_error('Oczekiwano danych JSON.', 400)
        body = request.get_json(silent=True)
        if not isinstance(body, dict) or set(body) != {'answers'}:
            return response_error('Oczekiwano obiektu z polem answers.', 400)
        try:
            return response_ok(evaluate(exercise_id, body['answers']))
        except (ValueError, TypeError) as exc:
            return response_error(str(exc), 400)
