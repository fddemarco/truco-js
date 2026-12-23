"""A Modo Fiesta run: the hidden deck, the reveals, the grants and what stays active
(docs/party-mode.md §1, §2).

`Match` holds a `PartyRun` when `GameConfig.party` is set. Before every deal it calls
`before_deal` (a mano less for the modifier in play, the next reveal, instants), then
`start_mano` (the mano's `ManoParty` with its deal hooks).

One modifier is in play at a time, for a number of manos (§1.3): a reveal that comes due while
another is in play waits for it to end, so they never stack.
"""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass
from typing import TYPE_CHECKING

from app.party import core
from app.party.core import LEDGER_CAP, trailing_odds
from app.truco.cards import Card
from app.truco.party import modifiers  # noqa: F401  (registers the catalogue)
from app.truco.party.base import REGISTRY, Grant, Kind, Modifier
from app.truco.party.mano import ManoParty
from app.truco.party.setup import PartySetup

if TYPE_CHECKING:
    from app.truco.config import GameConfig
    from app.truco.match import Match

SCORE_INSTANTS = frozenset({"al_reves", "robin_hood", "doble_o_nada"})  # at most one a run


def catalogue() -> list[type[Modifier]]:
    """Every modifier a run can draw, in registration order."""
    return [cls for cls in REGISTRY.values() if cls.drawn]


def reveal_step(target: int) -> int:
    """Combined points between reveals: 10 in a partido a 30 (§1.1)."""
    return max(1, round(target / 3))


def pool(config: GameConfig, setup: PartySetup) -> list[type[Modifier]]:
    allowed = set(setup.modifiers) if setup.modifiers is not None else None
    return [
        cls
        for cls in catalogue()
        if cls.available(config) and (allowed is None or cls.id in allowed)
    ]


def draft(rng: random.Random, config: GameConfig, setup: PartySetup) -> list[str]:
    """The run's hidden deck (the core's draft, `app.party.core.draft`) from the modifiers that
    fit this table."""
    return core.draft(rng, pool(config, setup), setup.intensity, SCORE_INSTANTS)


@dataclass
class Reveal:
    id: str
    team: int | None  # who received it (None: the whole table, or both teams)
    at: int  # combined score when it was revealed
    # Why that team (§1.4): each team's score at the sorteo and the chance it had. None without
    # a sorteo, and in games saved before these were kept.
    score: tuple[int, int] | None = None
    odds: float | None = None


@dataclass
class InPlay:
    """The modifier in play."""

    id: str
    team: int | None
    left: int  # manos left, counting the one on the table (`PartyRun.manos_left`)


class PartyRun:
    # Games saved before modifiers lasted a number of manos have none: what they held ends at
    # their next deal.
    in_play: InPlay | None = None

    def __init__(self, setup: PartySetup, config: GameConfig) -> None:
        self.setup = setup
        self.rng = random.Random(setup.seed)
        self.deck = draft(self.rng, config, setup)
        self.step = reveal_step(config.scoring.target)
        self.revealed: list[Reveal] = []
        self.charges: dict[int, list[Modifier]] = {0: [], 1: []}
        self.stage: Modifier | None = None
        self.ledger = [0, 0]  # powers received by each team (§2.3)
        self.mano: ManoParty | None = None
        self._at_deal: list[Modifier] = []  # instants that act on the next deal

    @property
    def next_at(self) -> int | None:
        """The combined score of the next reveal, if any is left (already reached: it waits for
        the modifier in play to end)."""
        if len(self.revealed) >= len(self.deck):
            return None
        return self.step * (len(self.revealed) + 1)

    def rules(self) -> list[Modifier]:
        """The rule in play (the mano's effects and passive charges are added by ManoParty)."""
        return [self.stage] if self.stage else []

    # --- the deal -----------------------------------------------------------------------

    def before_deal(self, match: Match) -> None:
        """Runs at the deal, after reclamos: the modifier in play has a mano less, and when none
        is left in play the next one the combined score reached is revealed (§1.1)."""
        self._age()
        if self.in_play is None and self.next_at is not None and sum(match.score) >= self.next_at:
            self._reveal(REGISTRY[self.deck[len(self.revealed)]], match)

    @property
    def manos_left(self) -> int:
        """Manos left for the modifier in play, counting the one on the table: a charge nobody
        holds any more was used, so it ends with this one."""
        now = self.in_play
        if now is None:
            return 0
        spent = REGISTRY[now.id].kind == Kind.CARGA and not any(self.charges.values())
        return 1 if spent else now.left

    def _age(self) -> None:
        if self.in_play is not None and self.manos_left > 1:
            self.in_play.left -= 1
            return
        self.in_play = self.stage = None
        self.charges = {0: [], 1: []}  # a power not used in time is lost

    def start_mano(
        self, hands: dict[int, list[Card]], order: Sequence[int], deck: list[Card]
    ) -> ManoParty:
        """The mano's party: the deal hooks run on `hands` (changed in place)."""
        hooks = [*self._at_deal, *self.rules()]
        mano = ManoParty(self, deck, self.rng, hands=hands, order=list(order), hooks=hooks)
        self._at_deal = []
        for m in sorted(hooks, key=lambda m: m.order):
            m.on_deal(mano)
        self.mano = mano
        return mano

    # --- grants -------------------------------------------------------------------------

    def _grant(self, mod: type[Modifier], score: Sequence[int]) -> tuple[int | None, float | None]:
        """The team that receives it and the chance it had, by sorteo; else neither."""
        if mod.grant != Grant.SORTEO:
            return None, None
        if score[0] == score[1]:
            return self.rng.randrange(2), 0.5
        trailing = 0 if score[0] < score[1] else 1
        leader = 1 - trailing
        odds = trailing_odds(abs(score[0] - score[1]))
        if self.ledger[trailing] - self.ledger[leader] > LEDGER_CAP:
            odds = 0.5
        return (trailing, odds) if self.rng.random() < odds else (leader, 1 - odds)

    def _reveal(self, mod: type[Modifier], match: Match) -> None:
        score = (match.score[0], match.score[1])  # before an instant moves it
        team, odds = self._grant(mod, score)
        why = score if odds is not None else None
        self.revealed.append(Reveal(mod.id, team, sum(score), why, odds))
        self._activate(mod, team, match)

    def _activate(self, mod: type[Modifier], team: int | None, match: Match) -> None:
        self.in_play = InPlay(mod.id, team, mod.manos)
        teams = [team] if team is not None else [0, 1] if mod.grant == Grant.AMBOS else []
        for t in teams:
            self.ledger[t] += mod.power
        if mod.kind == Kind.CARGA:
            for t in teams:
                self.charges[t].append(mod(team=t))
        elif mod.kind == Kind.ETAPA:
            self.stage = mod(team=team)
        else:
            instant = mod(team=team)
            instant.on_reveal(match)
            self._at_deal.append(instant)
