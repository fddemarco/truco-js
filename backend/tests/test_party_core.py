"""Modo Fiesta's game-agnostic core (`app/party/core.py`, docs/party-mode.md §1, §2, §11)."""

import random

from app.party.core import LEDGER_CAP, Schedule, sorteo, trailing_odds


def share(standing, ledger, unit=1, runs=4000) -> list[float]:
    rng = random.Random(0)
    got = [0] * len(standing)
    for _ in range(runs):
        got[sorteo(rng, standing, ledger, unit)] += 1
    return [g / runs for g in got]


def test_the_sorteo_is_even_when_level():
    assert all(abs(s - 1 / 3) < 0.04 for s in share([5, 5, 5], [0, 0, 0]))


def test_the_sorteo_favours_the_last_side_by_the_gap():
    assert abs(share([10, 0], [0, 0])[1] - trailing_odds(10)) < 0.03
    # A game where points are bad passes them negated, with its own unit of points.
    assert abs(share([-90, -10], [0, 0], unit=5)[0] - trailing_odds(16)) < 0.03
    # With more sides, the rest share what the last side doesn't get.
    last, *others = share([0, 20, 20], [0, 0, 0])
    assert abs(last - 0.9) < 0.03 and abs(others[0] - others[1]) < 0.03


def test_the_ledger_cap_evens_the_sorteo():
    assert abs(share([0, 20], [LEDGER_CAP + 1, 0])[0] - 0.5) < 0.03


def test_the_schedule_reveals_one_per_step_in_deck_order():
    s = Schedule(["a", "b", "c"], 10)
    assert s.next_at == 10 and s.due(9) == []
    assert s.due(25) == ["a", "b"]
    assert Schedule([], 10).next_at is None
