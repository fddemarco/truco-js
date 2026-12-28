"""One side of `test_browser_pydantic.py`, in a process of its own:
`python browser_run.py real|browser OUT` plays every game with fixed luck on the offline tables,
with pydantic or its stand-in, and writes every answer."""

import base64
import json
import random
import secrets
import sys
import time
from collections.abc import Iterable
from importlib import import_module
from importlib.util import find_spec
from itertools import count
from pathlib import Path
from typing import Any

BACKEND = Path(__file__).parents[1]
MOVES = 25  # per table
ALTERED = 400  # requests per kind of body
PLAIN = random.Random
# How far the bots think, by the names their modules (`app/<game>/bots.py`) give it: enough to
# choose, as what they choose isn't what is tested here and thinking took most of the time.
THINKING = {"WORLDS": 2, "NODES": 300, "DEALS": 5, "CANDIDATES": 1}
JUNK = [
    *(None, True, False, 0, 1, -1, 3, 39, 1000, 2.0, 2.5, 1e400, "", "1", "1.0", " 7 ", "abc"),
    *("ñ", "á" * 50, "normal", "human", "bot", "oro", "true", "x ", [], {}, [1], [None]),
    *([[1, 2]], {"a": 1}, {"number": 1, "suit": "oro"}, [1] * 60),
]


def think_less(games: Iterable[str]) -> None:
    for game in games:
        if find_spec(f"app.{game}.bots"):
            bots = import_module(f"app.{game}.bots")
            for name, much in THINKING.items():
                if hasattr(bots, name):
                    setattr(bots, name, much)


def fix_luck() -> None:
    """The same cards, ids and times on every run."""
    ticks = count()
    time.time = lambda: 1_800_000_000 + next(ticks) * 0.05
    luck = random.Random(5)

    random.Random = lambda x=None: PLAIN(luck.getrandbits(64) if x is None else x)  # type: ignore
    random.seed(7)
    secrets.token_urlsafe = lambda n=16: base64.urlsafe_b64encode(luck.randbytes(n)).decode()[:n]


def altered(body: Any, pick: random.Random) -> Any:
    """A copy of a request with something of it dropped or replaced."""
    body = json.loads(json.dumps(body))
    for _ in range(pick.choice([1, 1, 1, 2, 3])):
        node, at = body, None
        while isinstance(node, dict | list) and node and (at is None or pick.random() < 0.7):
            key = pick.choice(list(node) if isinstance(node, dict) else range(len(node)))
            at = (node, key)
            node = node[key]
        if at is not None:
            holder, key = at
            if pick.random() < 0.2:
                del holder[key]
            else:
                holder[key] = json.loads(json.dumps(pick.choice(JUNK)))
    return body


def moves(game: str, view: dict[str, Any], sample: Any, pick: random.Random) -> list[Any]:
    """What to try on a turn: the hint, as this game's move, else the sample's."""
    hint = view.get("hint")
    tries: list[Any] = []
    if game == "truco":
        return [{"action": a} for a in pick.sample(view["actions"], min(1, len(view["actions"])))]
    if isinstance(hint, int):
        tries.append({"kind": "mover", "token": hint})
    elif isinstance(hint, list) and hint:
        tries += [{"kind": k, "cells": hint} for k in ("tirar", "disparar")] + [{"cells": hint}]
    elif isinstance(hint, dict):
        said = {k: v for k, v in hint.items() if v is not None}
        tries.append(said)
        for kind in ("jugar", "tirar", "anotar", "cambiar", "pasar"):
            tries.append({**said, "kind": kind})
        if "change" in said:
            tries.append({"kind": "cambiar", "letters": said["change"]})
    return [*tries, {"kind": "tirar"}, sample.move]


def main(which: str, out: str) -> None:
    sys.path.insert(0, str(BACKEND))
    if which == "browser":
        sys.path.insert(0, str(BACKEND / "browser"))
    import pydantic

    assert (pydantic.VERSION == "lite") == (which == "browser")
    from app.games import schemas
    from app.games.catalogue import GAMES
    from app.games.local import LocalTables
    from tests.samples import SAMPLES

    list(GAMES.values())
    think_less(GAMES)
    fix_luck()
    tables, answers, saves = LocalTables(), [], []
    asked: dict[tuple[str, str], list[Any]] = {}
    played = dict.fromkeys(GAMES, 0)

    def request(method: str, path: str, body: Any = None, token: str | None = None) -> Any:
        headers = {"X-Seat-Token": token} if token else {}
        raw = tables.request(method, path, None, headers, json.dumps(body) if body else None)
        answers.append([method, path, raw])
        return json.loads(raw)

    for path in ("bots/presets", "games/scoring", "games/party/modifiers"):
        request("GET", f"/api/{path}")
    pick = random.Random(9)
    formats = [("reglamento", 6), ("parejas", 4), ("pica_pica", 2)]
    for game, entry in GAMES.items():
        if game == "truco":
            rooms = [
                ({"format": f, "mode": m}, n) for f, n in formats for m in ("strict", "interactive")
            ]
        else:
            rooms = [({**r.options, "assisted": True}, r.places) for r in SAMPLES[game].rooms]
        for options, places in rooms:
            seats = [{"kind": "human", "name": "Ñandú"}, *[{"kind": "bot"}] * (places - 1)]
            body = {**options, "speed": "instant", "seats": seats}
            made = request("POST", f"/api/{entry.path}", body)
            assert made["status"] == 201, (game, made)
            asked.setdefault((game, "create"), []).append(body)
            table = made["body"]["id"]
            seat = {"seat": 0, "name": "Ñandú"}
            token = request("POST", f"/api/games/{table}/join", seat)["body"]["token"]
            if game in SAMPLES and (before := SAMPLES[game].before):
                res = request("POST", f"/api/{entry.path}/{table}/play", before, token)
                assert res["status"] == 200, (game, res)
                asked.setdefault((game, "play"), []).append(before)
            for _ in range(MOVES):
                view = request("GET", f"/api/games/{table}", token=token)["body"]
                if view.get("result"):
                    break
                for move in moves(game, view, SAMPLES.get(game), pick):
                    route = "act" if game == "truco" else "play"
                    res = request("POST", f"/api/{entry.path}/{table}/{route}", move, token)
                    asked.setdefault((game, route), []).append(move)
                    if res["status"] == 200:
                        played[game] += 1
                        break
            view = json.loads(tables.request("GET", f"/api/games/{table}"))
            seeded, random.Random = random.Random, PLAIN  # a pickle names the class
            saves.append([table, tables.dump(table), view["body"]["version"]])
            random.Random = seeded

    checked = []
    for (game, route), bodies in asked.items():
        entry = GAMES[game]
        model = {"create": entry.create, "play": entry.play, "act": schemas.ActRequest}[route]
        assert model is not None
        for _ in range(ALTERED):
            body = altered(pick.choice(bodies), pick)
            try:
                got = model.model_validate(body)
                said: Any = [repr(got.model_dump()), got.model_dump(mode="json")]
            except pydantic.ValidationError as e:
                said = e.errors(include_url=False)
            checked.append([game, route, json.dumps(body), json.dumps(said)])

    kept = {"answers": answers, "checked": checked, "saves": saves, "played": played}
    Path(out).write_text(json.dumps(kept))


if __name__ == "__main__":
    main(*sys.argv[1:])
