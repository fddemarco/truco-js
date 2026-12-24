"""Request examples for the interactive API docs (`/api/docs`): Swagger UI offers them in a
dropdown, ready to send. `tests/test_openapi.py` checks that each one validates."""

from typing import Any

from fastapi.openapi.models import Example

Examples = dict[str, Example]


def _act(summary: str, action: dict[str, Any], description: str = "") -> Example:
    example: Example = {"summary": summary, "value": {"action": action}}
    if description:
        example["description"] = description
    return example


CREATE_EXAMPLES: Examples = {
    "pica_pica_vs_bot": {
        "summary": "Pica-pica against a bot (strict)",
        "description": "One against one: no señas, no nos vamos al mazo.",
        "value": {
            "mode": "strict",
            "format": "pica_pica",
            "seats": [{"kind": "human", "name": "Franco"}, {"kind": "bot"}],
        },
    },
    "parejas_pica_pica": {
        "summary": "2 v 2 with pica-pica, you and three bots (strict)",
        "description": "Redondas alternate with pica-pica, two duelos a mano.",
        "value": {
            "mode": "strict",
            "format": "parejas_pica_pica",
            "seats": [{"kind": "human"}, {"kind": "bot"}, {"kind": "bot"}, {"kind": "bot"}],
        },
    },
    "parejas_strict": {
        "summary": "Parejas, you and three bots (strict)",
        "description": "Two against two: señas as moves (`/act` with kind `sena`).",
        "value": {
            "mode": "strict",
            "format": "parejas",
            "seats": [{"kind": "human"}, {"kind": "bot"}, {"kind": "bot"}, {"kind": "bot"}],
        },
    },
    "parejas_interactive": {
        "summary": "Parejas, you and three bots (interactive)",
        "description": "A real table: cantos out of turn, declared envido, timed señas (`/sena`).",
        "value": {
            "mode": "interactive",
            "format": "parejas",
            "seats": [{"kind": "human"}, {"kind": "bot"}, {"kind": "bot"}, {"kind": "bot"}],
        },
    },
    "reglamento_custom": {
        "summary": "Reglamento, 3 v 3, to 15 with custom team names",
        "value": {
            "mode": "strict",
            "format": "reglamento",
            "scoring": {"target": 15},
            "team_names": ["Los de acá", "Los de allá"],
            "seats": [{"kind": "human", "name": "Franco"}] + [{"kind": "bot"}] * 5,
        },
    },
}

JOIN_EXAMPLES: Examples = {
    "seat_0": {"summary": "Seat 0", "value": {"seat": 0, "name": "Franco"}},
    "with_character": {
        "summary": "Seat 2, with a character",
        "value": {"seat": 2, "name": "Ana", "character": "calculadora"},
    },
}

ACT_EXAMPLES: Examples = {
    "jugar": _act("Play a card", {"kind": "jugar", "card": {"number": 1, "suit": "espada"}}),
    "envido": _act("Cantar envido", {"kind": "envido"}),
    "real_envido": _act("Cantar real envido", {"kind": "real_envido"}),
    "falta_envido": _act("Cantar falta envido", {"kind": "falta_envido"}),
    "flor": _act(
        "Cantar flor", {"kind": "flor"}, "At a table with flor (`scoring.flor`): it is compulsory."
    ),
    "contraflor": _act("Cantar contraflor", {"kind": "contraflor"}, "As an answer to a flor."),
    "contraflor_al_resto": _act("Cantar contraflor al resto", {"kind": "contraflor_al_resto"}),
    "truco": _act("Cantar truco", {"kind": "truco"}),
    "retruco": _act(
        "Cantar retruco", {"kind": "retruco"}, "As an answer to truco, it accepts it too."
    ),
    "vale_cuatro": _act("Cantar vale cuatro", {"kind": "vale_cuatro"}),
    "quiero": _act("Quiero", {"kind": "quiero"}),
    "no_quiero": _act("No quiero", {"kind": "no_quiero"}),
    "mazo": _act("Me voy al mazo", {"kind": "me_voy_al_mazo"}),
    "nos_vamos": _act(
        "Nos vamos al mazo (the whole team)", {"kind": "nos_vamos_al_mazo"}, "With partners."
    ),
    "sena": _act(
        "Seña (strict): ancho de espadas",
        {"kind": "sena", "sena": "sena_01"},
        "Strict games with partners: a free move, up to 3 between two moves of the game. "
        "Interactive games use `POST /{game_id}/sena`.",
    ),
    "declarar": _act(
        "Declare your tanto (interactive)",
        {"kind": "declarar", "number": 27},
        "After an envido is querido (11.4). You may bluff; `reclamar` checks it.",
    ),
    "son_buenas": _act("Son buenas (interactive)", {"kind": "son_buenas"}),
    "reclamar": _act("Reclamar (interactive)", {"kind": "reclamar"}),
    "tapar": _act(
        "Play a card face down (interactive)",
        {"kind": "tapar", "card": {"number": 4, "suit": "copa"}},
    ),
}

SENA_EXAMPLES: Examples = {
    "ancho_de_espadas": {
        "summary": "Ancho de espadas: raise both eyebrows",
        "value": {"sena": "sena_01", "spot": "cejas", "duration_ms": 800},
    },
    "ancho_de_bastos": {
        "summary": "Ancho de bastos: wink the right eye, to seat 2",
        "value": {"sena": "sena_02", "spot": "ojo_derecho", "duration_ms": 600, "target": 2},
    },
    "buen_envido": {
        "summary": "Buen envido: wrinkle the nose",
        "value": {"sena": "sena_12", "spot": "nariz", "duration_ms": 800},
    },
}
