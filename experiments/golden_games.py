"""Seeded games recorded by the Python engine, for the TypeScript sim core's parity test.

The bots' simulator (`frontend/src/lib/bots/sim/`) is a fast TypeScript port of the strict
engine. This script plays seeded matches here, the spec, and writes every deal, every move,
the legal moves before it and the points after it, so the TS tests can replay them and must
agree on all of it.

Moves mix uniform random legal moves (they reach odd corners: folding with calls pending,
raises on raises) and the preset bots (they reach the late score: falta envido in both halves).

Actions are encoded as in the sim core (`app/truco/codes.py`). Pica-pica games are replayed by
`sim/duel.ts`; pairs (2 v 2) and full table (3 v 3) by `sim/teamTable.ts`, with the observers who
noticed each signal (the engine draws them at random) recorded after the step.

    cd backend && uv run python ../experiments/golden_games.py [--matches 60] [--seed 1]
"""

import argparse
import json
import random
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

from app.bots.settings import PRESETS  # noqa: E402
from app.bots.strategy import choose_action  # noqa: E402
from app.truco.codes import card_id, code  # noqa: E402
from app.truco.config import Format, GameConfig  # noqa: E402
from app.truco.hand import ActionKind  # noqa: E402
from app.truco.match import Match  # noqa: E402
from app.truco.scoring import Scoring  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "frontend/src/lib/bots/sim/golden"
TARGETS = (30, 30, 30, 15)  # a short match now and then reaches the end score more often


FORMATS = {
    "pica_pica": Format.PICA_PICA,
    "pairs": Format.PAIRS,  # 2 v 2, every full table hand (sim/team table.ts)
    "full_table": Format.FULL_TABLE,  # 3 v 3, every full table hand (sim/team table.ts)
}


def seen_counts(hand, players: int) -> list[int]:
    return [len(hand.signals_seen(s)) for s in range(players)]


def record(seed: int, fmt: str = "pica_pica") -> dict:
    rng = random.Random(seed)
    target = TARGETS[seed % len(TARGETS)]
    config = GameConfig(format=FORMATS[fmt], scoring=Scoring(target=target))
    players = config.players
    match = Match(rng=rng, config=config)
    presets = [rng.choice(PRESETS).settings for _ in range(players)]
    randomness = rng.choice((0.1, 0.5, 0.9))  # share of uniform random moves
    hands = []
    while not match.finished:
        dealer = match.dealer
        hand = match.deal()
        cards = [[card_id(c) for c in hand.dealt[s]] for s in range(players)]
        steps = []
        while not hand.finished:
            seat = hand.to_act
            assert seat is not None
            legal = hand.legal_actions()
            if rng.random() < randomness:
                action = rng.choice(legal)
            else:
                action = choose_action(hand, presets[seat], rng, seat)
            before = seen_counts(hand, players) if players > 2 else None
            match.play(action, seat)
            step = [seat, code(action), sorted(code(a) for a in legal), list(hand.points)]
            if before is not None and action.kind == ActionKind.SIGNAL:
                # Who noticed the signal (the engine draws it): the sim replays it as given.
                after = seen_counts(hand, players)
                step.append([s for s in range(players) if after[s] > before[s]])
            steps.append(step)
        hands.append({"dealer": dealer, "cards": cards, "steps": steps, "score": list(match.score)})
    assert match.result is not None
    return {"seed": seed, "target": target, "hands": hands, "winner": match.result.winner}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--matches", type=int, default=60)
    parser.add_argument("--team-matches", type=int, default=20)
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    for fmt in FORMATS:
        path = OUT / f"{fmt}.jsonl"
        n = args.matches if fmt == "pica_pica" else args.team_matches
        with path.open("w") as f:
            for i in range(n):
                f.write(json.dumps(record(args.seed + i, fmt), separators=(",", ":")) + "\n")
        print(f"{n} matches -> {path.relative_to(Path.cwd().parent)}")


if __name__ == "__main__":
    main()
