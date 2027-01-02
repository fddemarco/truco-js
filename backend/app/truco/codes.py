"""Small-int codes for strict one-against-one moves, shared with the TypeScript sim core
(`frontend/src/lib/bots/sim/actions.ts`): 0-39 play that card (suit index x 10 + number index,
`new_deck()` order), then envido 40, real envido 41, falta envido 42, truco 43, retruco 44,
vale cuatro 45, quiero 46, no quiero 47, fold 48; with partners (`sim/table.ts`) also
team fold 49 and the signals 50-57 (`Signal` order).

The golden games (`experiments/golden_games.py`) and the client-side bots' seats
(`app/games/session.py`) speak these codes.
"""

from collections.abc import Sequence

from app.truco.cards import NUMBERS, Card, Suit
from app.truco.hand import Action, ActionKind
from app.truco.signals import Signal

SUITS = list(Suit)
CODES = {
    ActionKind.ENVIDO: 40,
    ActionKind.REAL_ENVIDO: 41,
    ActionKind.FALTA_ENVIDO: 42,
    ActionKind.TRUCO: 43,
    ActionKind.RETRUCO: 44,
    ActionKind.VALE_CUATRO: 45,
    ActionKind.QUIERO: 46,
    ActionKind.NO_QUIERO: 47,
    ActionKind.DECK: 48,
    ActionKind.TEAM_FOLD: 49,
}
SIGNAL_BASE = 50
SIGNALS = list(Signal)


def card_id(card: Card) -> int:
    return SUITS.index(card.suit) * 10 + NUMBERS.index(card.number)


def card_of(card: int) -> Card:
    """The card with that id (`card_id`'s inverse); ValueError outside 0-39."""
    if not 0 <= card < len(SUITS) * len(NUMBERS):
        raise ValueError(f"no card {card}")
    return Card(NUMBERS[card % 10], SUITS[card // 10])


def signal_code(signal: Signal) -> int:
    return SIGNAL_BASE + SIGNALS.index(signal)


def code(action: Action) -> int:
    """The code of a move; ValueError for one the sim doesn't have (interactive moves)."""
    if action.kind == ActionKind.PLAY:
        assert action.card is not None
        return card_id(action.card)
    if action.kind == ActionKind.SIGNAL:
        assert action.signal is not None
        return signal_code(action.signal)
    if action.kind not in CODES:
        raise ValueError(f"no code for {action.kind}")
    return CODES[action.kind]


def sim_code(action: Action) -> int | None:
    """The code of a move, or None for one the sim doesn't have."""
    try:
        return code(action)
    except ValueError:
        return None


def legal_by_code(legal: Sequence[Action], wanted: int) -> Action | None:
    """The legal move with that code, if any."""
    return next((a for a in legal if sim_code(a) == wanted), None)
