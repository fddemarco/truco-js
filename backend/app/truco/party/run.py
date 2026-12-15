"""A Modo Fiesta run: the hidden deck, the reveals, the grants and what stays active
(docs/party-mode.md §1, §2).

`Match` holds a `PartyRun` when `GameConfig.party` is set. Before every deal it calls
`before_deal` (reveals due, instants, the mano's `ManoParty` with its deal hooks) and after every
mano `after_mano` (stages that last a number of manos).
"""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass
from typing import TYPE_CHECKING

from app.truco.cards import Card
from app.truco.party import modifiers  # noqa: F401  (registers the catalogue)
from app.truco.party.base import REGISTRY, Grant, Kind, Modifier
from app.truco.party.mano import ManoParty
from app.truco.party.setup import Intensity, PartySetup

if TYPE_CHECKING:
    from app.truco.config import GameConfig
    from app.truco.match import Match

DECK_SIZE = 5  # at most five modifiers a partido
# Intensity -> (lowest and highest sum of the five powers, legendaries allowed) (§2.2).
BUDGETS: dict[Intensity, tuple[int, int, int]] = {
    Intensity.SUAVE: (8, 11, 0),
    Intensity.NORMAL: (11, 14, 1),
    Intensity.CAOS: (15, 18, 2),
}
# How often each rarity is drawn, by intensity: a chaotic run leans on the rare ones.
RARITY_WEIGHT: dict[Intensity, dict[str, int]] = {
    Intensity.SUAVE: {"comun": 4, "rara": 1, "legendaria": 1},
    Intensity.NORMAL: {"comun": 3, "rara": 2, "legendaria": 1},
    Intensity.CAOS: {"comun": 1, "rara": 3, "legendaria": 3},
}
SCORE_INSTANTS = {"al_reves", "robin_hood", "doble_o_nada"}  # at most one a run
MAX_STAGES = 2
LEDGER_CAP = 6  # beyond this edge in powers received, the sorteo goes back to 50/50 (§2.3)
TRIES = 400


def catalogue() -> list[type[Modifier]]:
    """Every registered modifier, in registration order."""
    return list(REGISTRY.values())


def reveal_step(target: int) -> int:
    """Combined points between reveals: 10 in a partido a 30 (§1.1)."""
    return max(1, round(target / 3))


def trailing_odds(gap: int) -> float:
    """The chance that the trailing team receives a sorteo modifier (§1.4)."""
    return 0.5 + 0.02 * min(gap, 20)


def pool(config: GameConfig, setup: PartySetup) -> list[type[Modifier]]:
    allowed = set(setup.modifiers) if setup.modifiers is not None else None
    return [
        cls
        for cls in REGISTRY.values()
        if cls.available(config) and (allowed is None or cls.id in allowed)
    ]


def _penalty(picks: Sequence[type[Modifier]], intensity: Intensity) -> int:
    low, high, legendaries = BUDGETS[intensity]
    total = sum(m.power for m in picks)
    miss = low - total if total < low else total - high if total > high else 0
    broken = max(0, sum(m.rarity() == "legendaria" for m in picks) - legendaries)
    broken += max(0, sum(m.id in SCORE_INSTANTS for m in picks) - 1)
    broken += max(0, sum(m.kind == Kind.ETAPA for m in picks) - MAX_STAGES)
    families = [m.family for m in picks if m.family is not None]
    broken += len(families) - len(set(families))
    return miss + 10 * broken


def _sample(
    rng: random.Random, options: list[type[Modifier]], n: int, intensity: Intensity
) -> list[type[Modifier]]:
    left = list(options)
    picks = []
    for _ in range(n):
        weights = [RARITY_WEIGHT[intensity][m.rarity()] for m in left]
        pick = rng.choices(left, weights)[0]
        left.remove(pick)
        picks.append(pick)
    return picks


def draft(rng: random.Random, config: GameConfig, setup: PartySetup) -> list[str]:
    """The run's hidden deck: up to five modifiers whose powers sum within the intensity's
    range, escalating (milder first, no legendary in the first two slots)."""
    options = pool(config, setup)
    n = min(DECK_SIZE, len(options))
    if n == 0:
        return []
    best: tuple[int, list[type[Modifier]]] | None = None
    for _ in range(TRIES):
        picks = _sample(rng, options, n, setup.intensity)
        penalty = _penalty(picks, setup.intensity)
        if best is None or penalty < best[0]:
            best = (penalty, picks)
        if penalty == 0:
            break
    assert best is not None
    picks = best[1]
    common = sorted(
        (m for m in picks if m.rarity() != "legendaria"),
        key=lambda m: m.power + rng.random() * 1.5,
    )
    deck = [m.id for m in common]
    for legend in (m for m in picks if m.rarity() == "legendaria"):
        lowest = min(2, len(deck))
        deck.insert(rng.randint(lowest, len(deck)), legend.id)
    return deck


@dataclass
class Reveal:
    id: str
    team: int | None  # who received it (None: the whole table, or both teams)
    at: int  # combined score when it was revealed


class PartyRun:
    def __init__(self, setup: PartySetup, config: GameConfig) -> None:
        self.setup = setup
        self.rng = random.Random(setup.seed)
        self.deck = draft(self.rng, config, setup)
        self.step = reveal_step(config.scoring.target)
        self.revealed: list[Reveal] = []
        self.charges: dict[int, list[Modifier]] = {0: [], 1: []}
        self.stage: Modifier | None = None
        self.stage_left: int | None = None  # manos left for a stage that lasts a few
        self.permanents: list[Modifier] = []
        self.ledger = [0, 0]  # powers received by each team (§2.3)
        self.mano: ManoParty | None = None
        self._at_deal: list[Modifier] = []  # instants that act on the next deal

    @property
    def next_at(self) -> int | None:
        """The combined score of the next reveal, if any is left."""
        if len(self.revealed) >= len(self.deck):
            return None
        return self.step * (len(self.revealed) + 1)

    def rules(self) -> list[Modifier]:
        """Stage and permanents (the mano's effects and passive charges are added by ManoParty)."""
        return [*([self.stage] if self.stage else []), *self.permanents]

    # --- the deal -----------------------------------------------------------------------

    def before_deal(self, match: Match) -> None:
        """Reveal what the combined score reached (§1.1). Runs at the deal, after reclamos."""
        while self.next_at is not None and sum(match.score) >= self.next_at:
            mod = REGISTRY[self.deck[len(self.revealed)]]
            team = self._grant(mod, match.score)
            self.revealed.append(Reveal(mod.id, team, sum(match.score)))
            self._activate(mod, team, match)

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

    def after_mano(self) -> None:
        if self.stage_left is not None:
            self.stage_left -= 1
            if self.stage_left <= 0:
                self.stage, self.stage_left = None, None

    # --- grants -------------------------------------------------------------------------

    def _grant(self, mod: type[Modifier], score: Sequence[int]) -> int | None:
        if mod.grant != Grant.SORTEO:
            return None
        if score[0] == score[1]:
            return self.rng.randrange(2)
        trailing = 0 if score[0] < score[1] else 1
        leader = 1 - trailing
        odds = trailing_odds(abs(score[0] - score[1]))
        if self.ledger[trailing] - self.ledger[leader] > LEDGER_CAP:
            odds = 0.5
        return trailing if self.rng.random() < odds else leader

    def _activate(self, mod: type[Modifier], team: int | None, match: Match) -> None:
        teams = [team] if team is not None else [0, 1] if mod.grant == Grant.AMBOS else []
        for t in teams:
            self.ledger[t] += mod.power
        if mod.kind == Kind.CARGA:
            for t in teams:
                self.charges[t].append(mod(team=t))
        elif mod.kind == Kind.ETAPA:
            self.stage = mod(team=team)
            self.stage_left = mod.manos
        elif mod.kind == Kind.PERMANENTE:
            self.permanents.append(mod(team=team))
        else:
            instant = mod(team=team)
            instant.on_reveal(match)
            self._at_deal.append(instant)
