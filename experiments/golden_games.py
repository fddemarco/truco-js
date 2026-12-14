"""Seeded games recorded by the Python engine, for the TypeScript sim core's parity test.

The bots' simulator (`frontend/src/lib/bots/sim/`) is a fast TypeScript port of the strict
engine. This script plays seeded partidos here, the spec, and writes every deal, every move,
the legal moves before it and the points after it, so the TS tests can replay them and must
agree on all of it.

Moves mix uniform random legal moves (they reach odd corners: mazo with cantos pending, raises
on raises) and the preset bots (they reach the late score: falta envido in malas and buenas).

Actions are encoded as in the sim core: 0-39 play that card (suit index x 10 + number index,
`new_deck()` order), then envido 40, real envido 41, falta envido 42, truco 43, retruco 44,
vale cuatro 45, quiero 46, no quiero 47, me voy al mazo 48.

    cd backend && uv run python ../experiments/golden_games.py [--partidos 60] [--seed 1]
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
from app.truco.cards import NUMBERS, Card, Suit  # noqa: E402
from app.truco.config import Format, GameConfig  # noqa: E402
from app.truco.hand import Action, ActionKind  # noqa: E402
from app.truco.match import Match  # noqa: E402
from app.truco.scoring import Scoring  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "frontend/src/lib/bots/sim/golden"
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
    ActionKind.MAZO: 48,
}
TARGETS = (30, 30, 30, 15)  # a short partido now and then reaches the end score more often


def card_id(card: Card) -> int:
    return SUITS.index(card.suit) * 10 + NUMBERS.index(card.number)


def code(action: Action) -> int:
    if action.kind == ActionKind.PLAY:
        assert action.card is not None
        return card_id(action.card)
    return CODES[action.kind]


def record(seed: int) -> dict:
    rng = random.Random(seed)
    target = TARGETS[seed % len(TARGETS)]
    config = GameConfig(format=Format.PICA_PICA, scoring=Scoring(target=target))
    match = Match(rng=rng, config=config)
    presets = [rng.choice(PRESETS).settings for _ in range(2)]
    randomness = rng.choice((0.1, 0.5, 0.9))  # share of uniform random moves
    manos = []
    while not match.finished:
        dealer = match.dealer
        hand = match.deal()
        cards = [[card_id(c) for c in hand.dealt[s]] for s in (0, 1)]
        steps = []
        while not hand.finished:
            seat = hand.to_act
            assert seat is not None
            legal = hand.legal_actions()
            if rng.random() < randomness:
                action = rng.choice(legal)
            else:
                action = choose_action(hand, presets[seat], rng, seat)
            match.play(action, seat)
            steps.append([seat, code(action), sorted(code(a) for a in legal), list(hand.points)])
        manos.append({"dealer": dealer, "cards": cards, "steps": steps, "score": list(match.score)})
    assert match.result is not None
    return {"seed": seed, "target": target, "manos": manos, "winner": match.result.winner}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--partidos", type=int, default=60)
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / "pica_pica.jsonl"
    with path.open("w") as f:
        for i in range(args.partidos):
            f.write(json.dumps(record(args.seed + i), separators=(",", ":")) + "\n")
    print(f"{args.partidos} partidos -> {path.relative_to(Path.cwd().parent)}")


if __name__ == "__main__":
    main()
