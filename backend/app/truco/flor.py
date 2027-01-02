"""Flor: a table rule, not in the rulebook (1.6: "sin flor"), on with `Scoring.flor`.

Three cards of one suit are a flor, worth 20 plus the three cards' envido values (20 to 38).
The rules are the Tournaments Bonaerenses' (their truco rulebook, 6.13 to 6.16), the most usual
way to play it (`docs/truco-variants.md`):

- A flor must be sung, before its player does anything else: on their first turn, or sooner when
  an envido or a truco is sung (the flor goes first). It voids the envido of the hand, even one
  already sung.
- No rival has one: 3 points for each flor of the team.
- A rival has one too: they answer it. No quiero gives 4; contraflor plays
  6 points for the best flor, 4 if refused; contraflor al resto plays what a falta envido is worth
  at this table plus 3 for each flor in the hand, 4 if refused, or 6 after a contraflor (raising
  accepts it, as in the envido, B.3). That settles every flor of the hand.
- A tie goes to whoever is closer to the opener, as in the envido (11.6).

The same in both rule modes: the table knows the cards, so a flor can't be hidden or made up.
"""

from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum

from app.truco.cards import Card

FLOR_POINTS = 3
FLOR_REFUSED_POINTS = 4  # no quiero to a flor, a contraflor or an al resto
CONTRAFLOR_POINTS = 6


class FlorCall(StrEnum):
    FLOR = "flor"
    CONTRAFLOR = "contraflor"
    AL_RESTO = "contraflor_al_resto"


def flor_value(cards: Sequence[Card]) -> int | None:
    """Three or more cards of one suit: 20 + the three best envido values of it (else None)."""
    best = None
    for suit in {c.suit for c in cards}:
        same = sorted((c.envido_value for c in cards if c.suit == suit), reverse=True)
        if len(same) >= 3:
            value = 20 + sum(same[:3])
            best = value if best is None else max(best, value)
    return best


@dataclass
class FlorResult:
    """A flor paid: one nobody could answer, or the contest between two teams' flores."""

    calls: list[FlorCall]
    accepted: bool  # the flores were compared (a contraflor accepted)
    team: int
    points: int
    winner_seat: int | None = None  # whose flor won, when they were compared
    value: int | None = None  # and how much it was worth
    chanter: int | None = None  # who sang the one that nobody answered, or that was refused


@dataclass
class FlorState:
    """The flor of a hand (or duel), at a table that plays with it."""

    sung: list[int] = field(default_factory=list)  # seats, in order
    calls: list[FlorCall] = field(default_factory=list)  # the chain waiting for an answer
    chanter: int | None = None  # who sang the last of `calls`; None: nothing to answer
    settled: bool = False  # two teams' flores met: no more are sung
    results: list[FlorResult] = field(default_factory=list)
