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
        "description": "One against one: no signals, no team fold.",
        "value": {
            "mode": "strict",
            "format": "pica_pica",
            "seats": [{"kind": "human", "name": "Franco"}, {"kind": "bot"}],
        },
    },
    "pairs_pica_pica": {
        "summary": "2 v 2 with pica-pica, you and three bots (strict)",
        "description": "Full tables alternate with pica-pica, two duels a hand.",
        "value": {
            "mode": "strict",
            "format": "pairs_pica_pica",
            "seats": [{"kind": "human"}, {"kind": "bot"}, {"kind": "bot"}, {"kind": "bot"}],
        },
    },
    "pairs_strict": {
        "summary": "Pairs, you and three bots (strict)",
        "description": "Two against two: signals as moves (`/act` with kind `signal`).",
        "value": {
            "mode": "strict",
            "format": "pairs",
            "seats": [{"kind": "human"}, {"kind": "bot"}, {"kind": "bot"}, {"kind": "bot"}],
        },
    },
    "pairs_interactive": {
        "summary": "Pairs, you and three bots (interactive)",
        "description": "A real table: calls out of turn, a declared envido, timed `/signal`s.",
        "value": {
            "mode": "interactive",
            "format": "pairs",
            "seats": [{"kind": "human"}, {"kind": "bot"}, {"kind": "bot"}, {"kind": "bot"}],
        },
    },
    "rulebook_custom": {
        "summary": "Rulebook, 3 v 3, to 15 with custom team names",
        "value": {
            "mode": "strict",
            "format": "rulebook",
            "scoring": {"target": 15},
            "team_names": ["Our side", "Their side"],
            "seats": [{"kind": "human", "name": "Franco"}] + [{"kind": "bot"}] * 5,
        },
    },
}

JOIN_EXAMPLES: Examples = {
    "seat_0": {"summary": "Seat 0", "value": {"seat": 0, "name": "Franco"}},
    "with_character": {
        "summary": "Seat 2, with a character",
        "value": {"seat": 2, "name": "Ana", "character": "calculator"},
    },
}

ACT_EXAMPLES: Examples = {
    "play": _act("Play a card", {"kind": "play", "card": {"number": 1, "suit": "sword"}}),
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
    "deck": _act("Fold", {"kind": "fold"}),
    "team_fold": _act("Fold, the whole team", {"kind": "team_fold"}, "With partners."),
    "signal": _act(
        "Signal (strict): ancho of swords",
        {"kind": "signal", "signal": "signal_01"},
        "Strict games with partners: a free move, up to 3 between two moves of the game. "
        "Interactive games use `POST /{game_id}/signal`.",
    ),
    "declare": _act(
        "Declare your tally (interactive)",
        {"kind": "declare", "number": 27},
        "After an envido is accepted (11.4). You may bluff; `claim` checks it.",
    ),
    "son_buenas": _act("Son buenas (interactive)", {"kind": "son_buenas"}),
    "claim": _act("Reclamar (interactive)", {"kind": "claim"}),
    "cover": _act(
        "Play a card face down (interactive)",
        {"kind": "cover", "card": {"number": 4, "suit": "cup"}},
    ),
}

SIGNAL_EXAMPLES: Examples = {
    "ancho_of_swords": {
        "summary": "Ancho de espadas: raise both eyebrows",
        "value": {"signal": "signal_01", "spot": "eyebrows", "duration_ms": 800},
    },
    "ancho_of_clubs": {
        "summary": "Ancho of clubs: wink the right eye, to seat 2",
        "value": {"signal": "signal_02", "spot": "right_eye", "duration_ms": 600, "target": 2},
    },
    "good_envido": {
        "summary": "Good envido: wrinkle the nose",
        "value": {"signal": "signal_12", "spot": "nose", "duration_ms": 800},
    },
}
