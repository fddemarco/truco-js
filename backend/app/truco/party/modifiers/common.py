"""Helpers the modifiers share."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.truco.table import team_of

if TYPE_CHECKING:
    from app.truco.hand import Action, Contest


def power(mod_id: str, **fields) -> Action:
    """A `usar_poder` action for the modifier `mod_id`."""
    from app.truco.hand import Action, ActionKind

    return Action(ActionKind.PODER, power=mod_id, **fields)


def rivals(contest: Contest, seat: int, *, with_cards: bool = True) -> list[int]:
    """The rivals still in this mano (or duelo), in play order."""
    return [
        s
        for s in contest.seats
        if team_of(s) != team_of(seat)
        and s in contest.active
        and (contest.hands[s] or not with_cards)
    ]


def has_played(contest: Contest, seat: int) -> bool:
    return any(s == seat for ronda in contest.rounds for s, _ in ronda)


def envido_still_open(contest: Contest) -> bool:
    """No envido resolved yet and still the first ronda (11.2)."""
    return contest.envido is None and not contest.results
