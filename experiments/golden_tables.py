"""Seeded tables played by the Python sessions, for the parity tests of the engines in TypeScript
(`frontend/src/lib/<game>/engine/`): what the recorder of every game shares. Each game has its own,
`golden_<game>_tables.py`, with what its players do.

Each match is played through the offline tables (`app/games/local.py`), the way a page does: people,
server bots and the page's bots, with polls, mistakes, freed seats and games ended early. Chance,
the clock and the tokens are fixed, and the test fixes them the same way
(`frontend/src/lib/local/game/replay.ts`), so the same requests must get the same answers.

An answer is a whole view and would weigh megabytes: what is written is its hash, with the log lines
it left. `--full DIR` writes the answers too, to find what differs.

Of all the tables played, the ones kept are those that have something the others don't
(`Table.found`); `--all` keeps every one.

    cd backend && PYTHONPATH=.. uv run python -m experiments.golden_escoba_tables
        [--matches 100] [--seed 1] [--all] [--full DIR]
"""

import argparse
import hashlib
import json
import random
from collections import Counter
from functools import partial
from multiprocessing import Pool, get_context
from pathlib import Path
from typing import Any

from structlog.testing import capture_logs

from app.games import local, platform
from app.games.catalogue import GAMES

FRONTEND = Path(__file__).resolve().parents[1] / "frontend/src/lib"
PLAIN = random.Random
START = 1_800_000_000_000
CHARACTERS = ["shark", "rock", "volt", "rookie_karate", "rookie_inicio", "novice", None, None]
U32 = 0xFFFFFFFF


def mix(*numbers: int) -> int:
    """`mix` of `frontend/packages/lab/src/rng.ts`."""
    h = 0x811C9DC5
    for n in numbers:
        h = ((h ^ n) * 0x01000193) & U32
        h = ((h ^ (h >> 15)) * 0x2C1B3C6D) & U32
        h ^= h >> 12
    return h


class Luck(PLAIN):
    """The same numbers as `Rng` of `frontend/packages/lab/src/rng.ts`, for everything that the
    engine draws."""

    def seed(self, seed: Any = 0, *_: Any) -> None:
        if isinstance(seed, str):  # a hint's own dice: the table's id and its version
            name, version = seed.rsplit(":", 1)
            seed = mix(int(version), *map(ord, name))
        seed = seed if isinstance(seed, int) else 0
        self.a, self.b, self.c, self.d = 0x9E3779B9, 0x243F6A88, 0xB7E15162, seed & U32
        for _i in range(12):
            self.u32()

    def u32(self) -> int:
        t = (self.a + self.b + self.d) & U32
        self.d = (self.d + 1) & U32
        self.a = self.b ^ (self.b >> 9)
        self.b = (self.c + (self.c << 3)) & U32
        self.c = ((self.c << 21) | (self.c >> 11)) & U32
        self.c = (self.c + t) & U32
        return t

    def random(self) -> float:
        return self.u32() / 4294967296

    def _randbelow(self, n: int) -> int:
        return int(self.random() * n)


def plain(value: Any) -> Any:
    """As JavaScript writes it: whole numbers with no decimals, and the log's objects as text."""
    if isinstance(value, dict):
        return {str(k): plain(v) for k, v in value.items()}
    if isinstance(value, list | tuple):
        return [plain(v) for v in value]
    if isinstance(value, float) and value.is_integer():
        return int(value)
    return value if value is None or isinstance(value, bool | int | float) else str(value)


class Table:
    """One match, and everything that is asked of it."""

    game: str  # its folder in the frontend
    matches = 400  # how many are played, to choose from
    asked: list[list[Any]]

    def __init__(self, seed: int) -> None:
        self.pick = PLAIN(seed)  # what the players do; the engine's chance is its own
        self.now = START
        self.tokens: dict[int, str] = {}
        self.asked: list[list[Any]] = []
        self.full: list[Any] = []
        self.tables = local.LocalTables()
        self.seen: dict[int, int] = {}  # each seat's last step

        GAMES[self.game]  # its code is imported with the real chance
        luck = Luck(seed)
        given = 0

        def token(_: int = 16) -> str:
            nonlocal given
            given += 1
            return f"t{given}"

        def chance(own: Any = None) -> Luck:
            return Luck(own) if isinstance(own, str) else luck

        random.Random = chance  # type: ignore[assignment,misc]
        platform.secrets.token_urlsafe = token  # type: ignore[assignment]
        platform.now_ms = local.now_ms = lambda: self.now

    def ask(
        self, method: str, path: str, query: Any = None, body: Any = None, **headers: str
    ) -> Any:
        """A request some time after the last one. Kept: that time, the request, and the hash."""
        waited = self.pick.choice([0, 50, 400, 400, 1500, 7000])
        if self.pick.random() < 0.01:
            waited = 25_000  # long enough to look away
        self.now += waited
        headers = {k.replace("_", "-"): v for k, v in headers.items()}
        query = {k: str(v) for k, v in (query or {}).items() if v is not None}
        text = json.dumps(body) if body is not None else None
        with capture_logs() as logs:
            answer = json.loads(self.tables.request(method, path, query, headers, text))
        status = answer["status"]
        lines = [{k: v for k, v in e.items() if k not in ("reason", "exc")} for e in logs]
        # What an error says is for us to read, and each engine says it in its own words.
        told = [status, answer["body"] if status < 400 else None, answer["changed"], lines]
        whole = json.dumps(plain(told), sort_keys=True, ensure_ascii=False, separators=(",", ":"))
        self.asked.append(
            [
                waited,
                method,
                path,
                query,
                headers,
                body,
                hashlib.sha1(whole.encode(), usedforsecurity=False).hexdigest()[:10],
            ]
        )
        self.full.append(json.loads(whole))
        return answer["body"] if status < 400 else None

    def play(self) -> None:
        """Creates the table and plays it to the end."""
        raise NotImplementedError

    def found(self) -> set[str]:
        """What happened at it, in the words that tell it from the others."""
        raise NotImplementedError

    def kinds(self, players: int, people: int) -> list[str]:
        """Who sits where: `people`, and bots of the server and of the page."""
        kinds = ["human"] * people
        while len(kinds) < players:
            kinds.append(self.pick.choice(["bot", "client_bot", "client_bot"]))
        self.pick.shuffle(kinds)
        return kinds

    def seats(self, kinds: list[str]) -> list[dict[str, Any]]:
        """What a request says of each, for the games whose bots have a level."""
        pick = self.pick
        seats: list[dict[str, Any]] = []
        for i, kind in enumerate(kinds):
            seat: dict[str, Any] = {"kind": kind, "character": pick.choice(CHARACTERS)}
            if pick.random() < 0.5:
                seat["name"] = f" J{i} "
            if kind == "bot":
                seat |= {"level": pick.choice(["easy", "normal", "hard"]), "marker": "star"}
            if kind == "client_bot":
                seat["client_bot"] = "heur"
            seats.append(seat)
        return seats

    def made(self, made: dict[str, Any], kinds: list[str]) -> None:
        self.id, self.host = made["id"], made["host_token"]
        self.table: Any = self.tables.games[self.id]
        self.pages = {int(s): t for s, t in made["bot_tokens"].items()}
        self.people = [i for i, k in enumerate(kinds) if k == "human"]

    def at(self, rest: str = "") -> str:
        return f"/api/games/{self.id}{rest}"

    def join(self, seat: int) -> None:
        body = {"seat": seat, "name": self.pick.choice(["", "Ñandú"])}
        joined = self.ask("POST", self.at("/join"), body=body)
        if joined:
            self.tokens[seat] = joined["token"]
            self.seen.pop(seat, None)

    def look(self, seat: int) -> int | None:
        n = len(self.table.seats)
        return self.pick.choice([None, None, self.pick.randrange(n)])

    def since(self, seat: int) -> int | None:
        return self.seen.get(seat) if self.pick.random() < 0.9 else None

    def poll(self, seat: int | None) -> None:
        if seat is None:
            self.ask("GET", self.at(), {"since": self.pick.choice([None, 3])})
            return
        query = {"look": self.look(seat), "since": self.since(seat)}
        view = self.ask("GET", self.at(), query, x_seat_token=self.tokens[seat])
        self.seen[seat] = view["step"]

    def reset(self, seat: int) -> None:
        """The host frees a seat, and somebody takes it again."""
        self.ask("POST", self.at(f"/seats/{seat}/reset"), x_host_token=self.host)
        if self.table.seats[seat].token is None:
            self.join(seat)

    def stop(self, token: str | None = None) -> None:
        """A player gives up, or the host ends it (or somebody who isn't the host tries to)."""
        if token is not None:
            self.ask("POST", self.at("/forfeit"), x_seat_token=token)
        else:
            host = self.pick.choice([self.host, "no"])
            self.ask("POST", self.at("/end"), x_host_token=host)


type Kept = tuple[dict[str, Any], set[str]]


def record(table: type[Table], seed: int) -> Kept:
    played = table(seed)
    played.play()
    return {"seed": seed, "asked": played.asked}, played.found()


def record_full(table: type[Table], folder: Path, seed: int) -> None:
    played = table(seed)
    played.play()
    (folder / f"{seed}.json").write_text(json.dumps(played.full, ensure_ascii=False))


def golden_file(table: type[Table]) -> Path:
    return FRONTEND / table.game / "engine/golden.jsonl"


def changed(table: type[Table]) -> list[int]:
    """The recorded tables that Python plays in another way now. While there are two engines, that
    is when only Python's changed and `make golden` wasn't run."""
    golden = [json.loads(line) for line in golden_file(table).read_text().splitlines()]
    assert golden
    # A process per table: each one changes what chance and the clock are.
    with get_context("spawn").Pool(4, maxtasksperchild=1) as pool:
        played = pool.map(partial(record, table), [game["seed"] for game in golden], chunksize=1)
    again = [json.loads(json.dumps(game)) for game, _ in played]
    return [a["seed"] for a, b in zip(golden, again, strict=True) if a != b]


def fewest(played: list[Kept]) -> list[Kept]:
    """The tables that have, between them, all that happened in more than a few."""
    times = Counter(thing for _, things in played for thing in things)
    left = {thing for thing, n in times.items() if n > 2}
    kept = []
    while left:
        # The most new things for what the table weighs.
        best = max(played, key=lambda p: len(p[1] & left) / len(p[0]["asked"]) ** 0.5)
        kept.append(best)
        left -= best[1]
    return sorted(kept, key=lambda p: p[0]["seed"])


def main(table: type[Table]) -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--matches", type=int, default=table.matches)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--all", action="store_true", help="keep every table")
    parser.add_argument("--full", type=Path, help="write here every answer, and the requests")
    args = parser.parse_args()
    out = args.full / "golden.jsonl" if args.full else golden_file(table)
    out.parent.mkdir(parents=True, exist_ok=True)
    # A process per table: each one changes what chance is.
    with Pool(maxtasksperchild=1) as pool:
        played = pool.map(
            partial(record, table), range(args.seed, args.seed + args.matches), chunksize=1
        )
        if not args.all:
            played = fewest(played)
        if args.full:
            pool.map(partial(record_full, table, args.full), [g["seed"] for g, _ in played], 1)
    lines = [json.dumps(game, ensure_ascii=False, separators=(",", ":")) for game, _ in played]
    out.write_text("\n".join(lines) + "\n")
    asked = sum(len(game["asked"]) for game, _ in played)
    print(f"{len(played)} tables, {asked} requests, {out.stat().st_size // 1000} kB in {out}")
