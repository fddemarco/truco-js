"""Batalla naval's server bots, at three levels. A bot only gets a `Chart`, what its player knows
of the rival's waters, so it can't look at where the ships are:

- `facil`: shoots anywhere and, after a hit, at any cell beside it.
- `normal`: as people play: skips a cell between shots, and follows the line of two hits.
- `dificil`: counts every way the ships afloat can still lie and shoots at the cell most of them
  cover.
"""

import random
from collections.abc import Collection
from enum import StrEnum

from app.naval.board import LENGTH, SIDE, beside, spots
from app.naval.game import Chart

HIT_WEIGHT = 50  # how much more each hit a way of lying covers makes it count


class NavalLevel(StrEnum):
    FACIL = "facil"
    NORMAL = "normal"
    DIFICIL = "dificil"


def choose(chart: Chart, count: int, level: NavalLevel, rng: random.Random) -> list[int]:
    """The `count` cells to shoot at. Each is chosen as if the ones before it had missed."""
    pick = {NavalLevel.FACIL: _anywhere, NavalLevel.NORMAL: _by_eye, NavalLevel.DIFICIL: _likeliest}
    out: list[int] = []
    for _ in range(count):
        left = Chart(chart.open - set(out), chart.hits, chart.afloat, chart.touching)
        out.append(rng.choice(sorted(pick[level](left))))
    return out


def _anywhere(chart: Chart) -> Collection[int]:
    return _next_to(chart, chart.hits) or chart.open


def _next_to(chart: Chart, hits: Collection[int]) -> set[int]:
    return {c for hit in hits for c in beside(hit) if c in chart.open}


def _by_eye(chart: Chart) -> Collection[int]:
    ends = {
        c
        for hit in chart.hits
        for c in beside(hit)
        if c in chart.open and 2 * hit - c in chart.hits & beside(hit)
    }
    if ends:
        return ends
    if near := _next_to(chart, chart.hits):
        return near
    alone = min(LENGTH[kind] for kind in chart.afloat) == 1
    return {c for c in chart.open if alone or sum(divmod(c, SIDE)) % 2 == 0} or chart.open


def _likeliest(chart: Chart) -> Collection[int]:
    counts = dict.fromkeys(chart.open, 0)
    possible = chart.open | chart.hits
    for kind in chart.afloat:
        for spot in spots(LENGTH[kind]):
            # A hit beside a ship that can't touch another is its own.
            if not spot.cells <= possible or (not chart.touching and spot.halo & chart.hits):
                continue
            weight = HIT_WEIGHT ** len(spot.cells & chart.hits)
            for cell in spot.cells & chart.open:
                counts[cell] += weight
    most = max(counts.values())
    return [c for c, n in counts.items() if n == most]
