"""Replaying a strict pica-pica partido from its record in the sim's codes (`codes.py`): every
mano's dealer, both hands and every move as (seat, code), as the bot lab's golden games and
the training records of `app/games/session.py` store it.

Each mano is dealt the recorded cards and each move must be legal when it is played, so a
record that replays is a partido the engine would have allowed; the result is the engine's,
not the record's word. Default canto points only (the sim's), any target.
"""

from collections.abc import Sequence
from dataclasses import dataclass

from app.truco.codes import card_of, legal_by_code
from app.truco.config import Format, GameConfig, RuleMode
from app.truco.match import Match, MatchResult
from app.truco.scoring import Scoring


@dataclass(frozen=True)
class ManoRecord:
    dealer: int
    cards: Sequence[Sequence[int]]  # seat 0's three, then seat 1's
    steps: Sequence[tuple[int, int]]  # (seat, code) in order


class ReplayError(ValueError):
    pass


def replay_pica_pica(target: int, manos: Sequence[ManoRecord]) -> MatchResult:
    """The partido's result once every mano is replayed; ReplayError if a deal, a move or the
    partido's end doesn't fit the rules."""
    if not manos:
        raise ReplayError("no manos")
    try:
        config = GameConfig(
            mode=RuleMode.STRICT, format=Format.PICA_PICA, scoring=Scoring(target=target)
        )
    except ValueError as e:
        raise ReplayError(str(e)) from e
    match = Match(first_dealer=manos[0].dealer, config=config)
    for number, mano in enumerate(manos, start=1):
        if match.finished:
            raise ReplayError(f"mano {number}: the partido was already over")
        if mano.dealer != match.dealer:
            raise ReplayError(f"mano {number}: seat {mano.dealer} doesn't deal (5.7)")
        try:
            cards = {s: [card_of(c) for c in mano.cards[s]] for s in (0, 1)}
        except (ValueError, IndexError) as e:
            raise ReplayError(f"mano {number}: {e}") from e
        flat = [c for s in (0, 1) for c in cards[s]]
        if len(cards[0]) != 3 or len(cards[1]) != 3 or len(set(flat)) != 6:
            raise ReplayError(f"mano {number}: two hands of three different cards")
        hand = match.deal(cards)
        for seat, wanted in mano.steps:
            if match.hand is None:
                raise ReplayError(f"mano {number}: moves after the mano ended")
            if hand.to_act != seat:
                raise ReplayError(f"mano {number}: seat {seat} moved out of turn")
            action = legal_by_code(hand.legal_actions(seat), wanted)
            if action is None:
                raise ReplayError(f"mano {number}: move {wanted} isn't legal for seat {seat}")
            match.play(action, seat)
        if match.hand is not None:
            raise ReplayError(f"mano {number} didn't end")
    if match.result is None:
        raise ReplayError("the partido didn't end")
    return match.result
