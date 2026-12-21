"""The parts of a Modo Fiesta run every game shares (docs/party-mode.md §1, §2): kinds, grants,
the setup, the draft of the hidden deck and the sorteo that favours whoever trails."""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass
from enum import StrEnum
from typing import Any, Literal, Protocol

Rarity = Literal["comun", "rara", "legendaria"]

DECK_SIZE = 5  # at most five modifiers a partida
MAX_STAGES = 2  # with five reveals, more would mean a stage replaced right away
LEDGER_CAP = 6  # beyond this edge in powers received, the sorteo is even (§2.3)
TRIES = 400


class Scope(StrEnum):
    """Who a modifier affects (party-mode §1.4)."""

    JUGADOR = "jugador"
    EQUIPO = "equipo"
    MESA = "mesa"


class Kind(StrEnum):
    """How long it lasts (party-mode §1.3)."""

    INSTANTANEO = "instantaneo"  # once, at the reveal or the deal right after it
    CARGA = "carga"  # a one-use power, held until used or the partida ends
    ETAPA = "etapa"  # a rule until the next reveal replaces it
    PERMANENTE = "permanente"  # until the end; stacks with the stage


class Grant(StrEnum):
    """Who receives it (party-mode §1.4)."""

    SORTEO = "sorteo"  # one side, drawn with odds favouring whoever trails
    AMBOS = "ambos"  # each side gets one
    MESA = "mesa"  # everyone


class Intensity(StrEnum):
    """How much the run's modifiers may swing the partida: their powers' sum (§2.2)."""

    SUAVE = "suave"
    NORMAL = "normal"
    CAOS = "caos"


@dataclass(frozen=True)
class PartySetup:
    intensity: Intensity = Intensity.NORMAL
    # Only these modifiers may be drawn (ids from the game's catalogue); None: every one that fits.
    modifiers: tuple[str, ...] | None = None
    seed: int | None = None  # the run's own stream: the deck and every party draw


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


def rarity_of(power: int) -> Rarity:
    """Común (1-2), rara (3), legendaria (4-5) (§2.1)."""
    return "comun" if power <= 2 else "rara" if power == 3 else "legendaria"


class Drafted(Protocol):
    """What the draft reads of a modifier class (each game's own base class; the draft takes
    them untyped, since their metadata are class variables)."""

    id: str
    power: int
    kind: Kind
    family: str | None

    @classmethod
    def rarity(cls) -> Rarity: ...


def penalty(
    picks: Sequence[Any],
    intensity: Intensity,
    exclusive: frozenset[str] = frozenset(),
    max_stages: int = MAX_STAGES,
) -> int:
    """How far a draw is from the intensity's budget and the rules a deck keeps (§2.2): at
    most one of `exclusive` (the score-altering instants), `max_stages` stages, one of a
    family."""
    low, high, legendaries = BUDGETS[intensity]
    total = sum(m.power for m in picks)
    miss = low - total if total < low else total - high if total > high else 0
    broken = max(0, sum(m.rarity() == "legendaria" for m in picks) - legendaries)
    broken += max(0, sum(m.id in exclusive for m in picks) - 1)
    broken += max(0, sum(m.kind == Kind.ETAPA for m in picks) - max_stages)
    families = [m.family for m in picks if m.family is not None]
    broken += len(families) - len(set(families))
    return miss + 10 * broken


def _sample(rng: random.Random, options: Sequence[Any], n: int, intensity: Intensity) -> list:
    left = list(options)
    picks = []
    for _ in range(n):
        weights = [RARITY_WEIGHT[intensity][m.rarity()] for m in left]
        pick = rng.choices(left, weights)[0]
        left.remove(pick)
        picks.append(pick)
    return picks


def draft(
    rng: random.Random,
    options: Sequence[Any],
    intensity: Intensity,
    exclusive: frozenset[str] = frozenset(),
    max_stages: int = MAX_STAGES,
) -> list[str]:
    """The run's hidden deck from `options`: up to five modifiers whose powers sum within the
    intensity's range, escalating (milder first, no legendary in the first two slots)."""
    n = min(DECK_SIZE, len(options))
    if n == 0:
        return []
    best: tuple[int, list] | None = None
    for _ in range(TRIES):
        picks = _sample(rng, options, n, intensity)
        cost = penalty(picks, intensity, exclusive, max_stages)
        if best is None or cost < best[0]:
            best = (cost, picks)
        if cost == 0:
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


def trailing_odds(gap: int) -> float:
    """The chance that whoever trails receives a sorteo modifier: 50% level, 70% ten behind,
    90% twenty or more (§1.4)."""
    return 0.5 + 0.02 * min(gap, 20)


def sorteo(
    rng: random.Random,
    standing: Sequence[int],
    ledger: Sequence[int],
    unit: int = 1,
) -> int:
    """Who of several sides receives a sorteo modifier (§1.4, §11.3): `standing` is how well
    each side is doing (higher is better; a game where points are bad passes them negated),
    `unit` the points that count as one of truco's. The last side gets it with
    `trailing_odds(gap / unit)`, else one of the others at random; even odds while the last
    side's ledger is more than `LEDGER_CAP` ahead of the poorest's."""
    sides = range(len(standing))
    if len(set(standing)) == 1:
        return rng.randrange(len(standing))
    last = min(sides, key=lambda s: standing[s])
    first = max(sides, key=lambda s: standing[s])
    odds = trailing_odds((standing[first] - standing[last]) // max(1, unit))
    if ledger[last] - min(ledger) > LEDGER_CAP:
        odds = 1 / len(standing)
    if rng.random() < odds:
        return last
    return rng.choice([s for s in sides if s != last])


@dataclass
class Reveal:
    id: str
    side: int | None  # who received it (a team or a seat; None: the whole table, or every side)
    at: int  # the progress (combined score, or hands played) when it was revealed


class Schedule:
    """When the deck's modifiers turn up: one every `step` of progress (truco and escoba: the
    combined score; chinchón: hands played), at the next deal (§1.1)."""

    def __init__(self, deck: list[str], step: int) -> None:
        self.deck = deck
        self.step = max(1, step)
        self.revealed: list[Reveal] = []

    @property
    def next_at(self) -> int | None:
        if len(self.revealed) >= len(self.deck):
            return None
        return self.step * (len(self.revealed) + 1)

    def due(self, progress: int) -> list[str]:
        """The ids that `progress` reached and are not revealed yet, in deck order (the caller
        reveals each with `reveal`)."""
        out = []
        k = len(self.revealed)
        while k < len(self.deck) and progress >= self.step * (k + 1):
            out.append(self.deck[k])
            k += 1
        return out
