"""Replaying a strict pica-pica partido from its record in the sim's codes (app/truco/replay.py):
the golden games the bots' sim replays, and records that break the rules."""

import json
from pathlib import Path

import pytest

from app.truco.replay import ManoRecord, ReplayError, replay_pica_pica

GOLDEN = Path(__file__).resolve().parents[3] / "frontend/src/lib/bots/sim/golden/pica_pica.jsonl"


def golden() -> list[dict]:
    return [json.loads(line) for line in GOLDEN.read_text().splitlines() if line]


def manos(game: dict) -> list[ManoRecord]:
    return [
        ManoRecord(m["dealer"], m["cards"], [(s[0], s[1]) for s in m["steps"]])
        for m in game["manos"]
    ]


def test_every_golden_game_replays_to_its_score():
    games = golden()
    assert games
    for game in games:
        result = replay_pica_pica(game["target"], manos(game))
        assert list(result.score) == game["manos"][-1]["score"]
        assert result.score[result.winner] == game["target"]  # 1.3: the first to the target


def test_a_move_out_of_turn_or_not_legal_is_refused():
    game = golden()[0]
    first = game["manos"][0]
    seat, move = first["steps"][0][:2]
    out_of_turn = manos(game)
    out_of_turn[0] = ManoRecord(first["dealer"], first["cards"], [(1 - seat, move)])
    with pytest.raises(ReplayError, match="out of turn"):
        replay_pica_pica(game["target"], out_of_turn)
    held = {c for hand in first["cards"] for c in hand}
    unseen = next(c for c in range(40) if c not in held)
    illegal = manos(game)
    illegal[0] = ManoRecord(first["dealer"], first["cards"], [(seat, unseen)])
    with pytest.raises(ReplayError, match="isn't legal"):
        replay_pica_pica(game["target"], illegal)


def test_deals_and_endings_must_fit_the_rules():
    game = golden()[0]
    first = game["manos"][0]
    with pytest.raises(ReplayError, match="doesn't deal"):  # 5.7: the deal passes right
        replay_pica_pica(game["target"], [*manos(game)[:1], manos(game)[0]])
    repeated = ManoRecord(first["dealer"], [first["cards"][0], first["cards"][0]], [])
    with pytest.raises(ReplayError, match="different cards"):
        replay_pica_pica(game["target"], [repeated])
    with pytest.raises(ReplayError, match="didn't end"):
        replay_pica_pica(game["target"], manos(game)[:-1])
    with pytest.raises(ReplayError, match="already over"):
        replay_pica_pica(game["target"], [*manos(game), manos(game)[0]])
    with pytest.raises(ReplayError, match="no card"):
        replay_pica_pica(game["target"], [ManoRecord(first["dealer"], [[40, 1, 2], [3, 4, 5]], [])])
    with pytest.raises(ReplayError):
        replay_pica_pica(5, manos(game))  # no such target
    with pytest.raises(ReplayError, match="no manos"):
        replay_pica_pica(30, [])
