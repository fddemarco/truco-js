"""The browser's own rules, for the lessons (`frontend/src/lib/ludo/rules.ts`), are the
engine's: both agree with `cases.json`, tables from random matches with what each token of a
seat can do with a die. Written again with `uv run python -m tests.ludo.test_shared`."""

import json
import random
from pathlib import Path
from typing import Any

from app.ludo.game import Config, Match

SHARED = Path(__file__).parents[3] / "frontend/src/lib/ludo/cases.json"


def can(sides: list[dict[str, Any]], seat: int, die: int, blockades: bool) -> list[Any]:
    """For each token of `seat`, where it goes and whom it eats; None if it can't move."""
    p = Match(Config(len(sides), len(sides[0]["tokens"]), blockades), random.Random(1))
    p.tokens = [list(s["tokens"]) for s in sides]
    ends = [p.target(seat, token, die) for token in range(p.config.pieces)]
    return [None if e is None else {"end": e, "eats": p.eaten(seat, e)} for e in ends]


def cases() -> list[dict[str, Any]]:
    rng, out = random.Random(7), []
    while len(out) < 80:
        config = Config(rng.choice([2, 3, 4]), 4, rng.random() < 0.8)
        p = Match(config, rng)
        p.deal()
        while not p.finished:
            seat = p.to_act
            assert seat is not None
            die = p.roll(seat)
            if p.die is None:
                continue
            sides = [{"arm": config.arm(i), "tokens": list(t)} for i, t in enumerate(p.tokens)]
            moves = can(sides, seat, die, config.blockades)
            # The ones that say something: a rival eaten, or a barrier or the goal in the way.
            if rng.random() < (0.3 if any(m and m["eats"] for m in moves) else 0.01):
                case = {"sides": sides, "seat": seat, "die": die, "blockades": config.blockades}
                out.append({**case, "can": moves})
            p.move(seat, rng.choice(list(p.moves())))
    return out[:80]


def test_the_browser_moves_as_the_engine() -> None:
    """L3 to L6."""
    shared = json.loads(SHARED.read_text())
    assert len(shared) == 80 and any(not c["blockades"] for c in shared)
    for c in shared:
        found = can(c["sides"], c["seat"], c["die"], c["blockades"])
        assert json.loads(json.dumps(found)) == c["can"]


if __name__ == "__main__":
    SHARED.write_text(json.dumps(cases(), separators=(",", ":")) + "\n")
