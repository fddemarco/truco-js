"""Envido: tally calculation, valid call sequences and points (cap. 11, Annex B)."""

from collections.abc import Mapping, Sequence
from enum import StrEnum
from itertools import combinations

from app.truco.cards import Card
from app.truco.score import LOWER_HALF_MAX, TARGET
from app.truco.table import team_of

PICA_PICA_FALTA_ENVIDO = 6


class EnvidoCall(StrEnum):
    ENVIDO = "envido"
    REAL_ENVIDO = "real_envido"
    FALTA_ENVIDO = "falta_envido"


_E, _R, _F = EnvidoCall
# Annex B.2: the only sequences allowed.
VALID_SEQUENCES = frozenset(
    {
        (_E,),
        (_R,),
        (_F,),
        (_E, _E),
        (_E, _R),
        (_E, _F),
        (_R, _F),
        (_E, _E, _F),
        (_E, _E, _R),
        (_E, _R, _F),
        (_E, _E, _R, _F),
    }
)
_VALUE = {_E: 2, _R: 3}


def tally(cards: Sequence[Card]) -> int:
    """Envido points of a hand. No flor: with three of a suit the best two count (1.6, 11.1)."""
    best = max(c.envido_value for c in cards)
    for a, b in combinations(cards, 2):
        if a.suit == b.suit:
            best = max(best, 20 + a.envido_value + b.envido_value)
    return best


def provable_tallies(cards: Sequence[Card]) -> set[int]:
    """Numbers these cards can show exactly (11.7): any single card, or 20 + a same-suit pair."""
    numbers = {c.envido_value for c in cards}
    numbers |= {
        20 + a.envido_value + b.envido_value for a, b in combinations(cards, 2) if a.suit == b.suit
    }
    return numbers


VALID_DECLARATIONS = tuple(range(0, 8)) + tuple(range(20, 34))


def said_in_order(
    order: Sequence[int], tallies: Mapping[int, int]
) -> tuple[dict[int, int | None], int]:
    """What each player would say at the table, from the opener, and who wins (11.4–11.6).

    The first declares. A player whose team leads stays silent; otherwise they declare if they
    beat the best number so far (a tie goes to whoever is closer to the opener, 11.6), else say "son
    buenas" (None). A player who stayed silent speaks when the turn comes round again with their
    team behind, so the winner is the real best tally. Strict mode resolves the envido from the
    real tallies, and this is what the table hears of it: a tally kept quiet is never revealed.
    """
    position = {seat: i for i, seat in enumerate(order)}

    def beats(seat: int, best: int) -> bool:
        if tallies[seat] != tallies[best]:
            return tallies[seat] > tallies[best]
        return position[seat] < position[best]

    said: dict[int, int | None] = {}
    best = order[0]
    said[best] = tallies[best]
    spoke = True
    while spoke:
        spoke = False
        for seat in order:
            if seat in said or team_of(seat) == team_of(best):
                continue
            spoke = True
            if beats(seat, best):
                said[seat] = tallies[seat]
                best = seat
            else:
                said[seat] = None
    return said, best


def rulebook_envido_points(calls: Sequence[EnvidoCall]) -> int:
    """Envido and real envido accepted, summed along the chain (Annex B.2)."""
    return sum(_VALUE[c] for c in calls)


def can_call(calls: Sequence[EnvidoCall], call: EnvidoCall) -> bool:
    return (*calls, call) in VALID_SEQUENCES


def envido_points(
    calls: Sequence[EnvidoCall],
    accepted: bool,
    *,
    pica_pica: bool,
    scores: tuple[int, int],
    winner: int,
) -> int:
    """Points the `winner` team gets for an envido sequence (Annex B.2/B.3, 11.9).

    No accepted = the sum of what was already on the table before the last call (minimum 1).
    """
    if not calls:
        raise ValueError("no envido calls")
    if tuple(calls) not in VALID_SEQUENCES:
        raise ValueError(f"invalid envido sequence: {calls}")
    if not accepted:
        return max(1, sum(_VALUE[c] for c in calls[:-1]))
    if calls[-1] == EnvidoCall.FALTA_ENVIDO:
        if pica_pica:
            return PICA_PICA_FALTA_ENVIDO
        if max(scores) <= LOWER_HALF_MAX:
            return TARGET - scores[winner]  # both in the lower half: it decides the match
        return TARGET - max(scores)
    return sum(_VALUE[c] for c in calls)
