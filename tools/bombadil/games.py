"""Partidos strict played at random by the engine, as the lines of log that `referee.ts` reads in
the page: thousands of manos in seconds, where a browser plays a few. `pnpm referee` runs it.

    uv run --project ../../backend python games.py [partidos] [seed]
"""

import json
import random
import sys
from dataclasses import replace
from multiprocessing import Pool
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[2] / "backend"))

from structlog.testing import capture_logs  # noqa: E402

from app.games.characters import Character  # noqa: E402
from app.games.platform import Seat  # noqa: E402
from app.games.session import GameSession  # noqa: E402
from app.truco.config import Format, GameConfig  # noqa: E402
from app.truco.hand import ActionKind as K  # noqa: E402

FORMATS = {2: [Format.PICA_PICA], 4: [Format.PAREJAS_PICA_PICA, Format.PAREJAS]}
FORMATS[6] = [Format.REGLAMENTO, Format.REDONDA]
# How often each move is made, against a card's 1: with every canto as likely as a card, a
# mano never gets to its third ronda.
ODDS = {K.MAZO: 0.03, K.NOS_VAMOS: 0.01, K.SENA: 0.002, K.QUIERO: 2, K.PLAY: 1}


def flat(value: object) -> object:
    """A field as the browser logs it: a list goes as JSON (`lib/local/server.ts`)."""
    return json.dumps(value) if isinstance(value, list) else value


def partido(seed: int) -> dict:
    rng = random.Random(seed)
    players = rng.choice([2, 4, 6])
    config = GameConfig(format=rng.choice(FORMATS[players]))
    config = replace(config, scoring=replace(config.scoring, target=rng.choice([15, 30])))
    seats = [Seat("human", f"J{i}", Character.ROCA) for i in range(players)]
    daring = rng.choice([0.05, 0.3])  # how much this table sings
    with capture_logs() as logs:
        game = GameSession("g", config, seats, random.Random(seed), speed="instant")
        tokens = [game.join(s) for s in range(players)]
        while not game.finished:
            hand = game.match.hand
            if hand is None:
                game.deal_at = 0
                game.tick(0)
                continue
            legal = hand.legal_actions(hand.to_act)
            odds = [ODDS.get(a.kind, daring) for a in legal]
            game.act(tokens[hand.to_act], rng.choices(legal, odds)[0])
    entries = [
        {
            "event": e.pop("event"),
            "fields": {k: flat(v) for k, v in e.items()} | {"source": "engine"},
        }
        for e in logs
    ]
    rules = {"players": players, "strict": True, "target": config.scoring.target}
    return {"seed": seed, "format": str(config.format), "rules": rules, "entries": entries}


if __name__ == "__main__":
    many, first = (int(a) for a in (sys.argv[1:] + ["200", "0"][len(sys.argv) - 1 :])[:2])
    with Pool() as pool:
        for played in pool.imap(partido, range(first, first + many), chunksize=8):
            print(json.dumps(played))
