"""How the server's bots answer a flor (`app/truco/flor.py`), for every bot: the browser's sims
have no flor, so the server plays these moves for them too (ADR 0010)."""

import random
from collections.abc import Sequence
from itertools import combinations

from app.bots.settings import BotSettings
from app.truco.cards import Suit, new_deck
from app.truco.flor import flor_value
from app.truco.hand import Action, ActionKind, Contest

K = ActionKind

# The chance of holding the best flor from which each move pays. No quiero gives 4 and losing a
# contraflor 6, so it takes a poor flor not to play it; al resto may be the whole match.
CONTRAFLOR = 0.4
ACCEPT_CONTRAFLOR = 0.3
AL_RESTO = 0.92
ACCEPT_AL_RESTO = 0.65


def flor_chance(contest: Contest, seat: int) -> float:
    """The chance that `seat`'s flor beats a rival's, any three cards of a suit it doesn't hold
    being as likely. A tie goes to whoever is closer to the opener."""
    mine = flor_value(contest.dealt[seat])
    assert mine is not None
    held = set(contest.dealt[seat])
    wins_ties = seat == contest.opener
    won = total = 0
    for suit in Suit:
        unseen = [c for c in new_deck() if c.suit == suit and c not in held]
        for cards in combinations(unseen, 3):
            theirs = flor_value(cards)
            assert theirs is not None
            total += 1
            won += mine > theirs or (mine == theirs and wins_ties)
    return won / total


def choose_flor(
    contest: Contest, seat: int, settings: BotSettings, rng: random.Random, legal: Sequence[Action]
) -> Action:
    """Sing the flor, or answer a rival's by the chance of winning; `bluff` raises a bad one."""
    kinds = {a.kind for a in legal}
    if K.FLOR in kinds:
        return Action(K.FLOR)
    chance = flor_chance(contest, seat)
    if K.CONTRAFLOR_AL_RESTO in kinds and chance >= AL_RESTO:
        return Action(K.CONTRAFLOR_AL_RESTO)
    if K.CONTRAFLOR in kinds:
        sings = chance >= CONTRAFLOR or rng.random() < settings.bluff
        return Action(K.CONTRAFLOR if sings else K.NO_QUIERO)
    accept = ACCEPT_CONTRAFLOR if K.CONTRAFLOR_AL_RESTO in kinds else ACCEPT_AL_RESTO
    return Action(K.QUIERO if chance >= accept else K.NO_QUIERO)
