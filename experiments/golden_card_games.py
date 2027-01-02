"""Seeded escoba and chinchón games recorded by the Python engines, for the TypeScript ports'
parity tests (`frontend/src/lib/escoba/sim/`, `frontend/src/lib/chinchon/sim/`).

Like `golden_games.py` for truco: the Python engine is the spec. Every shuffle is recorded as
the deck it left (the TS port deals from it), then every move with the legal moves before it
(chinchón's: the cuts), and each hand's count, so the TS tests replay the games and must agree
on all of it. Moves mix uniform random legal moves and the server bots at every level.

Card ids: escoba, suit x 10 + number index (the truco sim's ids: sword, club, coin, cup;
1-7, 10-12); chinchón, suit x 12 + number - 1, and 48, 49 for the jokers.

    cd backend && uv run python ../experiments/golden_card_games.py [--matches 40] [--seed 1]
"""

import argparse
import json
import random
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

from app.cards import NUMBERS_40, Suit  # noqa: E402
from app.chinchon import bots as chinchon_bots  # noqa: E402
from app.chinchon.cards import Joker  # noqa: E402
from app.chinchon.game import Config as ChinchonConfig  # noqa: E402
from app.chinchon.game import Match as ChinchonMatch  # noqa: E402
from app.escoba import bots as escoba_bots  # noqa: E402
from app.escoba.game import Config as EscobaConfig  # noqa: E402
from app.escoba.game import EscobaFormat  # noqa: E402
from app.escoba.game import Match as EscobaMatch  # noqa: E402

FRONTEND = Path(__file__).resolve().parents[1] / "frontend/src/lib"
SUITS = list(Suit)


class Recording(random.Random):
    """A Random that keeps every list it shuffles, as it left it."""

    def __init__(self, seed: int) -> None:
        super().__init__(seed)
        self.shuffles: list[list] = []

    def shuffle(self, x) -> None:  # type: ignore[override]
        super().shuffle(x)
        self.shuffles.append(list(x))


# --- escoba --------------------------------------------------------------------------------


def escoba_id(c) -> int:
    return SUITS.index(c.suit) * 10 + NUMBERS_40.index(c.number)


def escoba_move(m) -> list:
    return [escoba_id(m.card), sorted(escoba_id(c) for c in m.take)]


def escoba_key(m) -> str:
    card, take = escoba_move(m)
    return f"{card}:{'.'.join(map(str, take))}"


ESCOBA_FORMATS = list(EscobaFormat)


def record_escoba(seed: int) -> dict:
    rng = Recording(seed)
    fmt = ESCOBA_FORMATS[seed % len(ESCOBA_FORMATS)]
    target = (15, 21, 30)[seed % 3]
    match = EscobaMatch(EscobaConfig(fmt, target), rng)
    levels = [rng.choice(list(escoba_bots.EscobaLevel)) for _ in range(match.config.players)]
    randomness = rng.choice((0.1, 0.5, 0.9))
    hands = []
    while not match.finished:
        rng.shuffles.clear()
        hand = match.deal()
        deck = [escoba_id(c) for c in rng.shuffles[0]]
        steps = []
        while not hand.finished:
            seat = hand.to_act
            assert seat is not None
            legal = hand.legal(seat)
            if rng.random() < randomness:
                move = rng.choice(legal)
            else:
                move = escoba_bots.choose(hand, seat, levels[seat], rng)
            hand.play(seat, move)
            steps.append([seat, *escoba_move(move), sorted(escoba_key(m) for m in legal)])
        match.close()
        assert hand.result is not None
        hands.append(
            {
                "dealer": hand.dealer,
                "deck": deck,
                "steps": steps,
                "count": [[c.cards, c.coins, c.seven, c.seventy, c.escobas] for c in hand.result],
                "score": list(match.score),
            }
        )
    return {
        "seed": seed,
        "format": str(fmt),
        "players": match.config.players,
        "teams": match.config.teams,
        "target": target,
        "hands": hands,
        "winner": match.winner,
    }


# --- chinchón ------------------------------------------------------------------------------


def chinchon_id(c) -> int:
    if isinstance(c, Joker):
        return 47 + c.index
    return SUITS.index(c.suit) * 12 + c.number - 1


def chinchon_move(m) -> list:
    return [m.kind, m.source, chinchon_id(m.card) if m.card is not None else None]


def record_chinchon(seed: int) -> dict:
    rng = Recording(seed)
    players = (2, 3, 4)[seed % 3]
    deck_size = (50, 48, 40)[(seed // 3) % 3]
    config = ChinchonConfig(
        players=players,
        deck=deck_size,
        limit=(100, 101)[seed % 2],
        minus_ten=seed % 5 != 0,
        rejoin=seed % 4 == 1,
    )
    match = ChinchonMatch(config, rng)
    levels = [rng.choice(list(chinchon_bots.ChinchonLevel)) for _ in range(players)]
    randomness = rng.choice((0.05, 0.2, 0.5))
    hands = []
    while not match.finished:
        rng.shuffles.clear()
        hand = match.deal()
        deck = [chinchon_id(c) for c in rng.shuffles[0]]
        steps = []
        while not hand.finished:
            seat = hand.to_act
            assert seat is not None
            legal = hand.legal(seat)
            if rng.random() < randomness:
                move = rng.choice(legal)
            else:
                move = chinchon_bots.choose(hand, seat, levels[seat], rng)
            hand.play(seat, move)
            # The throws are every card but a joker and the pile's; the cuts are the test.
            cuts = sorted(chinchon_id(m.card) for m in legal if m.kind == "cut")
            steps.append([seat, *chinchon_move(move), cuts])
        rebuilt = [chinchon_id(c) for c in rng.shuffles[1]] if len(rng.shuffles) > 1 else None
        match.close()
        hands.append(
            {
                "seats": list(hand.seats),
                "dealer": hand.dealer,
                "deck": deck,
                "rebuilt": rebuilt,
                "steps": steps,
                "cutter": hand.cutter,
                "chinchon": hand.chinchon,
                "points": [hand.points.get(s) for s in range(players)],
                "scores": list(match.scores),
                "out": sorted(match.out),
            }
        )
    return {
        "seed": seed,
        "players": players,
        "deck": deck_size,
        "limit": config.limit,
        "minus_ten": config.minus_ten,
        "rejoin": config.rejoin,
        "hands": hands,
        "winner": match.winner,
    }


def write(path: Path, games: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w") as f:
        for g in games:
            f.write(json.dumps(g, separators=(",", ":")) + "\n")
    print(f"{len(games)} matches -> {path.relative_to(FRONTEND.parents[2])}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--matches", type=int, default=40)
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()
    seeds = range(args.seed, args.seed + args.matches)
    write(FRONTEND / "escoba/sim/golden/escoba.jsonl", [record_escoba(s) for s in seeds])
    few = range(args.seed, args.seed + max(1, args.matches // 2))  # chinchón's run long
    write(FRONTEND / "chinchon/sim/golden/chinchon.jsonl", [record_chinchon(s) for s in few])


if __name__ == "__main__":
    main()
