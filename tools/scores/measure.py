"""Work out each game's table of scores: what its plays are worth, and the percentile of each
score, in `frontend/src/lib/<game>/scores.json`. With it `$lib/cheers/percentile.ts` tells how
rare a play is.

    cd backend && uv run python ../tools/scores/measure.py [game...] [--seconds 60]

A game takes part with a file here, `<game>.py`, whose `plays(rng)` has the server's bots play
one game and gives the score of every play. The UI works out the same score in the
game's `lib/<game>/cheers.ts`: change them together, and run this again after changing what a
play is worth.
"""

import argparse
import importlib
import json
import random
import sys
import time
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(ROOT / "backend"), str(HERE)]

GAMES = sorted(f.stem for f in HERE.glob("*.py") if f.stem != Path(__file__).stem)
# Under the first a play is nothing special, and over the second all are as rare: the table
# goes from one to the other.
FROM, TO = 80.0, 99.9


def percentiles(scores: Counter[int]) -> list[tuple[int, float]]:
    """Every score with its percentile: the plays worth less, and half of the ones worth the
    same (many games have few different scores)."""
    plays = scores.total()
    below = 0
    rows: list[tuple[int, float]] = []
    for score, times in sorted(scores.items()):
        rows.append((score, round(100 * (below + times / 2) / plays, 1)))
        below += times
    return rows


def measure(game: str, seconds: float) -> str:
    plays = importlib.import_module(f"{game}").plays
    rng = random.Random(7)  # noqa: S311 (a game, not a secret)
    scores: Counter[int] = Counter()
    until = time.monotonic() + seconds
    while time.monotonic() < until:
        scores.update(plays(rng))
    rows = percentiles(scores)
    top = next((score for score, at in rows if at >= TO), rows[-1][0])
    table = [row for row in rows if row[1] >= FROM and row[0] <= top]
    lines = ",\n".join(f"    {json.dumps(row)}" for row in table)
    out = ROOT / "frontend" / "src" / "lib" / game / "scores.json"
    out.write_text(f'{{\n  "plays": {scores.total()},\n  "percentiles": [\n{lines}\n  ]\n}}\n')
    marks = {
        p: (score, round(100 * sum(n for s, n in scores.items() if s >= score) / scores.total(), 1))
        for p in (90, 95, 99)
        for score in [next((s for s, at in table if at >= p), None)]
        if score is not None
    }
    return f"{game}: {scores.total()} plays; from the percentile, (score, % of plays): {marks}"


def main() -> None:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n")[0])
    parser.add_argument("games", nargs="*", help=f"any of {', '.join(GAMES)} (default: all)")
    parser.add_argument("--seconds", type=float, default=60, help="how long each game plays")
    args = parser.parse_args()
    if unknown := set(args.games) - set(GAMES):
        parser.error(f"no {', '.join(sorted(unknown))} here: {', '.join(GAMES)}")
    games = args.games or GAMES
    with ProcessPoolExecutor() as pool:
        for line in pool.map(measure, games, [args.seconds] * len(games)):
            print(line)


if __name__ == "__main__":
    main()
