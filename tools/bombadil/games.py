"""Partidos played at random by the engine, as the lines of log that `referee.ts` reads in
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
from app.truco.config import Format, GameConfig, RuleMode  # noqa: E402
from app.truco.envido import VALID_DECLARATIONS, tanto  # noqa: E402
from app.truco.hand import Action, Contest, PicaPicaHand  # noqa: E402
from app.truco.hand import ActionKind as K  # noqa: E402
from app.truco.signals import SPOTS, Sena  # noqa: E402
from app.truco.scoring import ChainPoints, FaltaRule, PicaPicaRule, Scoring  # noqa: E402

VERSIONS = json.loads((Path(__file__).parent / "versions.json").read_text())
FORMATS = {2: [Format.PICA_PICA], 4: [Format.PAREJAS_PICA_PICA, Format.PAREJAS]}
FORMATS[6] = [Format.REGLAMENTO, Format.REDONDA]
# How often each move is made, against a card's 1: with every canto as likely as a card, a
# mano never gets to its third ronda.
ODDS = {K.MAZO: 0.03, K.NOS_VAMOS: 0.01, K.SENA: 0.002, K.QUIERO: 2, K.PLAY: 1}
# What only the interactive has.
LIVE = {K.TAPAR: 0.03, K.MOSTRAR: 0.05, K.RECLAMAR: 0.2, K.OBJETAR: 1, K.PERDON: 1}
LIVE |= {K.ACEPTAR_PERDON: 1}


def flat(value: object) -> object:
    """A field as the browser logs it: a list goes as JSON (`lib/local/server.ts`)."""
    return json.dumps(value) if isinstance(value, list) else value


def scoring(rng: random.Random) -> tuple[str, dict, Scoring]:
    """One of the versions, to 15, to 30 or to what it says, or a mix of its own."""
    name = rng.choice([*VERSIONS, "mix"])
    prefs = {"target": rng.choice([15, 30])} | VERSIONS.get(name, {})
    if name == "mix":
        prefs |= {"falta": str(rng.choice(list(FaltaRule))), "flor": rng.random() < 0.5}
        prefs |= {"early_mazo": rng.choice([1, 2]), "pica_pica": "diferencia"}
    return (
        name,
        prefs,
        Scoring.build(
            prefs["target"],
            [
                (c["chain"], ChainPoints(c["quiero"], c["no_quiero"]))
                for c in prefs.get("chains", [])
            ],
            falta=FaltaRule(prefs.get("falta", "reglamento")),
            flor=prefs.get("flor", False),
            early_mazo=prefs.get("early_mazo", 1),
            pica_pica=PicaPicaRule(prefs.get("pica_pica", "suma")),
        ),
    )


def live_move(
    game: GameSession, tokens: list[str], rng: random.Random, daring: float
) -> bool:
    """Interactive: a move of anyone who has one, more often of who the table waits for. Between
    manos, only a reclamo. False: nobody did anything."""
    match = game.match
    hand = match.hand
    seats = [s for s in range(len(tokens)) if match.actions_for(s)]
    if hand is not None and rng.random() < 0.02 and match.config.partners:
        contest = hand.current if isinstance(hand, PicaPicaHand) else hand
        # Somebody else's duelo, now and then (15.6).
        others = isinstance(hand, PicaPicaHand) and rng.random() < 0.2
        seat = rng.choice(range(len(tokens)) if others else sorted(contest.active))
        sena = rng.choice(list(Sena))
        game.sena(tokens[seat], sena, SPOTS[sena][0], 400, None)
        return True
    if not seats or (hand is None and rng.random() < 0.7):
        return False
    seat = rng.choice(seats)
    if hand is not None and rng.random() < 0.7:
        seat = hand.to_act
    legal = match.actions_for(seat)
    if legal[0].kind is K.DECLARAR or legal[0].kind is K.SON_BUENAS:
        assert hand is not None
        mine = (hand.current if isinstance(hand, PicaPicaHand) else hand).dealt[seat]
        number = tanto(mine) if rng.random() < 0.7 else rng.choice(VALID_DECLARATIONS)
        buenas = legal[-1].kind is K.SON_BUENAS and rng.random() < 0.3
        action = legal[-1] if buenas else Action.declare(number)
    else:
        odds = [(ODDS | LIVE).get(a.kind, daring) for a in legal]
        # A turn goes by too: with only these, half of what anyone does would be one of them.
        if seat != (hand and hand.to_act) and sum(odds) < rng.random():
            return True
        action = rng.choices(legal, odds)[0]
    game.act(tokens[seat], action)
    return True


def partido(seed: int) -> dict:
    rng = random.Random(seed)
    players = rng.choice([2, 4, 6])
    config = GameConfig(format=rng.choice(FORMATS[players]))
    version, prefs, points = scoring(rng)
    interactive = seed % 2 == 1
    mode = RuleMode.INTERACTIVE if interactive else RuleMode.STRICT
    config = replace(config, scoring=points, mode=mode)
    seats = [Seat("human", f"J{i}", Character.ROCA) for i in range(players)]
    daring = rng.choice([0.05, 0.3])  # how much this table sings
    hands = []  # of each mano, by seat
    with capture_logs() as logs:
        game = GameSession("g", config, seats, random.Random(seed), speed="instant")
        tokens = [game.join(s) for s in range(players)]
        while True:
            hand = game.match.hand
            if interactive and (hand is not None or game.match.history):
                if live_move(game, tokens, rng, daring):
                    continue
            if game.finished:
                break
            if hand is None:
                game.deal_at = 0
                game.tick(0)
                dealt = game.match.hand
                assert dealt is not None
                cards = dealt.dealt if isinstance(dealt, Contest) else dealt.hands
                hands.append([[str(c) for c in cards[s]] for s in range(players)])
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
    for entry, cards in zip(
        (e for e in entries if e["event"] == "game.dealt"), hands, strict=True
    ):
        entry["fields"]["hands"] = json.dumps(cards)
    rules = {
        "players": players,
        "strict": not interactive,
        "target": points.target,
        "redondas": config.format in (Format.PAREJAS, Format.REDONDA),
        "scoring": prefs,
    }
    name = f"{players // 2}v{players // 2} {config.format} {config.mode} {version}"
    return {"seed": seed, "format": name, "rules": rules, "entries": entries}


if __name__ == "__main__":
    many, first = (
        int(a) for a in (sys.argv[1:] + ["200", "0"][len(sys.argv) - 1 :])[:2]
    )
    with Pool() as pool:
        for played in pool.imap(partido, range(first, first + many), chunksize=8):
            print(json.dumps(played))
