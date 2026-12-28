"""Every Modo Fiesta modifier, played through whole partidos in every format it can be drawn for
and in both modes (docs/party-mode.md): the modifier is the only card in the deck, the human seat
plays at random (powers and reactions included) against server bots, and every view it gets
must hold the table's invariants. The engine tests (`truco/test_party.py`) check each
modifier's rule; this one checks that the game, the views and the API around it hold up,
which is where a modifier that works alone can still break a table.

The frontend renders views recorded from these games (`make party-views`,
`frontend/src/lib/components/party/views.json`) in `PartyTables.test.ts`.
"""

import json
import random
import types
from collections import Counter
from typing import Any
from unittest import mock

import pytest

from app.games import local, session
from app.games.local import LocalTables
from app.truco.config import Format, GameConfig, RuleMode
from app.truco.party import run
from app.truco.party.base import REGISTRY, Kind
from app.truco.party.modifiers.equipo import PASAR

BOT = {"kind": "bot", "bot_preset": "prolijo"}
PLAYERS = {"pica_pica": 2, "parejas": 4, "parejas_pica_pica": 4, "redonda": 6, "reglamento": 6}
MAX_REQUESTS = 6000
# What a `usar_poder` move may name: a modifier, a right every player has once one is
# revealed (¡Es falsa!: "desafiar"), or declining a reaction.
POWERS = set(REGISTRY) | {cls.right for cls in REGISTRY.values() if cls.right} | {PASAR}


def configs(mod_id: str) -> list[tuple[str, str]]:
    cls = REGISTRY[mod_id]
    return [
        (fmt, mode)
        for fmt in PLAYERS
        for mode in ("strict", "interactive")
        if cls.available(GameConfig(mode=RuleMode(mode), format=Format(fmt)))
    ]


DRAWN = sorted(cls.id for cls in run.catalogue())


def cases() -> list[tuple[str, str, str]]:
    """Every modifier in each of its formats, the modes taking turns from one format to the next:
    each pair of modifier, format and mode is played, in half the partidos that all three
    together would take."""
    out = []
    for i, mod_id in enumerate(DRAWN):
        modes: dict[str, list[str]] = {}
        for fmt, mode in configs(mod_id):
            modes.setdefault(fmt, []).append(mode)
        for j, (fmt, each) in enumerate(modes.items()):
            chosen = each if len(modes) == 1 else [each[(i + j) % len(each)]]
            out += [(mod_id, fmt, mode) for mode in chosen]
    return out


CASES = cases()


def key(c: dict) -> tuple[int, str]:
    return c["number"], c["suit"]


def check(view: dict, mods: list[str], last: dict | None) -> None:
    """What every view must hold, whatever the modifiers did."""
    me, party = view["me"], view["party"]
    assert party is not None
    target = view["target"]
    assert all(0 <= s <= target for s in view["score"]), view["score"]
    if last is not None:
        assert view["hand_number"] >= last["hand_number"]  # scores may drop (Robin Hood)
    # The deck: only these modifiers, each revealed once at a combined score it reached.
    assert party["slots"] == len(mods)
    ids = [r["id"] for r in party["revealed"]]
    assert len(ids) == len(set(ids)) and set(ids) <= set(mods), ids
    # One in play at a time, the last one revealed, with the powers it gave and nothing else.
    now = party["in_play"]
    held = {m for team in party["charges"] for m in team}
    if now is None:
        assert not held
    else:
        assert now["id"] == ids[-1] and 1 <= now["manos_left"] <= now["manos"]
        assert held <= {now["id"]}
    # Cards: no real card twice in the viewer's hand, nor in one seat's stack, nor on the table
    # unless a fake face is in play (a carta falsa fuerte may wear a card dealt to someone else).
    mine = [key(c) for c in view["my_cards"]]
    assert len(mine) == len(set(mine)), mine
    fakes = party["tricked"] or any(party["falsas"])
    stacks = [[key(c) for c in s["played"] if c["number"]] for s in view["seats"]]
    for stack in stacks:
        assert fakes or len(stack) == len(set(stack)), stack
    table = Counter(c for stack in stacks for c in stack)
    assert fakes or all(n == 1 for n in table.values()), table
    for s in view["seats"]:
        assert 0 <= s["cards_left"] <= 4
    # Who acts: a reaction stops the mano for its seat only.
    if party["reaction"] is not None and view["result"] is None:
        assert view["to_act"] == party["reaction"]["seat"]
    if view["to_act"] == me and view["result"] is None and view["deal_at"] is None:
        assert view["actions"], "the viewer must act and has no move"
    for a in view["actions"]:
        if a["kind"] == "usar_poder":
            assert a["power"] in POWERS, a


# What a modifier at work changes in the view: a view right after one is worth drawing.
PARTY_FIELDS = (
    "revealed",
    "charges",
    "in_play",
    "effects",
    "uses",
    "face_up",
    "peeks",
    "flor",
    "challenges",
    "falsas",
)


def notable(view: dict, last: dict | None) -> bool:
    party = view["party"]
    if last is None:
        return False
    return (
        party["reaction"] is not None
        or any(party[f] != last["party"][f] for f in PARTY_FIELDS)
        or any(c.get("effect") for c in view["my_cards"])
    )


def play(mods: list[str], fmt: str, mode: str, seed: int, samples: int = 0) -> dict[str, Any]:
    """A partido with only `mods` in the deck, revealed as soon as points are scored, the deals
    and the bots seeded. Returns the last view, whether a charge was spent (`spent`) and up to
    `samples` views that show the modifiers at work."""
    seeded = types.SimpleNamespace(Random=lambda *_: random.Random(seed))
    with (
        mock.patch.object(session, "random", seeded),
        mock.patch.object(run, "reveal_step", lambda _: 1),
    ):
        return _play(mods, fmt, mode, random.Random(seed), seed, samples)


def _play(
    mods: list[str], fmt: str, mode: str, rng: random.Random, seed: int, samples: int
) -> dict[str, Any]:
    tables = LocalTables()

    def call(method: str, path: str, body: Any = None, token: str | None = None) -> dict:
        headers = {"X-Seat-Token": token} if token else {}
        data = json.dumps(body) if body is not None else None
        out = json.loads(tables.request(method, path, {}, headers, data))
        assert out["status"] in (200, 201), (method, path, body, out)
        return out["body"]

    seats = [{"kind": "human"}] + [BOT] * (PLAYERS[fmt] - 1)
    party = {"seed": seed, "modifiers": mods}
    body = {"mode": mode, "format": fmt, "seats": seats, "party": party}
    game = call("POST", "/api/games", body)["id"]
    token = call("POST", f"/api/games/{game}/join", {"seat": 0, "name": "Ana"})["token"]
    view, last = call("GET", f"/api/games/{game}", token=token), None
    spent, kept = False, []
    for _ in range(MAX_REQUESTS):
        check(view, mods, last)
        if last is not None:
            held = sum(map(len, view["party"]["charges"]))
            spent |= held < sum(map(len, last["party"]["charges"]))
            if len(kept) < samples and notable(view, last):
                kept.append(view)
        if view["result"] is not None:
            return {"view": view, "spent": spent, "samples": kept}
        last = view
        if view["to_act"] != view["me"] or not view["actions"]:
            view = call("GET", f"/api/games/{game}", token=token)
            continue
        actions = view["actions"]
        own = [a for a in actions if a["kind"] == "usar_poder"]
        action = rng.choice(own if own and rng.random() < 0.5 else actions)
        view = call("POST", f"/api/games/{game}/act", {"action": action}, token)
    raise AssertionError(f"{mods} {fmt} {mode}: the partido didn't end")


@pytest.fixture(autouse=True)
def _deal_at_once(monkeypatch):
    # The table's wait between manos is always over: every request deals when due.
    monkeypatch.setattr(local, "now_ms", lambda: 10**15)


@pytest.mark.parametrize(("mod_id", "fmt", "mode"), CASES)
def test_a_partido_with_the_modifier_holds_up(mod_id, fmt, mode):
    out = play([mod_id], fmt, mode, seed=sum(map(ord, mod_id + fmt + mode)))
    view = out["view"]
    if view["hand_number"] > 1:  # a falta envido can end it in the first mano, before a deal
        assert [r["id"] for r in view["party"]["revealed"]] == [mod_id]


@pytest.mark.parametrize("mod_id", [m for m in DRAWN if REGISTRY[m].kind == Kind.CARGA])
def test_every_charge_gets_spent(mod_id):
    """A charge nobody can ever spend is broken: within a few partidos someone spends it
    (a passive one, like Seguro de truco, when the engine applies it)."""
    for fmt, mode in configs(mod_id):
        for seed in range(6):
            if play([mod_id], fmt, mode, seed)["spent"]:
                return
    raise AssertionError(f"nobody ever spent {mod_id}")


def test_a_flor_is_told_at_the_table():
    """The partidos above may deal none: here, the first seed that does."""
    for seed in range(20):
        views = play(["flor"], "redonda", "strict", seed, samples=500)["samples"]
        if view := next((v for v in views if v["party"]["flor"]), None):
            break
    else:
        raise AssertionError("no flor in 20 partidos")
    flor = view["party"]["flor"]
    mine = [n for seat, n in flor["values"].items() if int(seat) % 2 == flor["team"]]
    [told] = [e for e in view["events"] if e["kind"] == "flor_fiesta"]
    assert told["team"] == flor["team"] and told["number"] == max(mine)
    assert told["points"][flor["team"]] == flor["points"] and told["points"][1 - flor["team"]] == 0


def test_every_modifier_is_played_in_all_its_formats_and_modes():
    for mod_id in DRAWN:
        played = [(fmt, mode) for m, fmt, mode in CASES if m == mod_id]
        assert played
        for part in (0, 1):
            assert {c[part] for c in played} == {c[part] for c in configs(mod_id)}
