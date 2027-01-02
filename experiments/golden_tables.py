"""Seeded tables played by the Python session, for the parity test of the engine in TypeScript
(`frontend/src/lib/truco/engine/`).

Each match is played through the offline tables (`app/games/local.py`), the way a page does: people,
server bots and the page's bots, in every format, mode and variant, with signals, claims, polls,
mistakes, freed seats and games ended early. Chance, the clock and the tokens are fixed, and the
test fixes them the same way, so the same requests must get the same answers.

An answer is a whole view and would weigh megabytes: what is written is its hash, with the log lines
it left. `--full DIR` writes the answers too, to find what differs.

Of all the tables played, the ones kept are those that have something the others don't: a move, a
feat or an ending, in its mode and format (`--all` keeps every one).

    cd backend && uv run python ../experiments/golden_tables.py [--matches 400] [--seed 1] [--all]
        [--full DIR]
"""

import argparse
import hashlib
import json
import random
import sys
from collections import Counter
from multiprocessing import Pool
from pathlib import Path
from typing import Any

BACKEND = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

from structlog.testing import capture_logs  # noqa: E402

from app.games import local, platform  # noqa: E402
from app.truco.hand import Contest, PicaPicaHand  # noqa: E402
from app.truco.signals import SPOTS, Signal  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "frontend/src/lib/truco/engine/golden.jsonl"
PLAIN = random.Random
START = 1_800_000_000_000
FORMATS = {
    "rulebook": 6,
    "full_table": 6,
    "pairs": 4,
    "pairs_pica_pica": 4,
    "pica_pica": 2,
}
PRESETS = ["tidy", "envido-lover", "cautious", "bluffer", "thrifty"]
CHARACTERS = ["shark", "rock", "volt", "rookie_karate", "rookie_inicio", "novice", None, None]
CHAINS = [
    {"chain": ["envido", "real_envido"], "quiero": 3, "no_quiero": None},
    {"chain": ["envido", "envido"], "quiero": None, "no_quiero": 4},
    {"chain": ["falta_envido"], "quiero": 9},
    {"chain": ["truco"], "quiero": 3, "no_quiero": 2},
    {"chain": ["truco", "vale_cuatro"], "quiero": 7},
]
# How often each move is made, against a card's 1: with every call as likely as a card, a hand
# never gets to its third round.
ODDS = {"fold": 0.03, "team_fold": 0.01, "signal": 0.01, "quiero": 2, "play": 1, "cover": 0.03}
ODDS |= {"show": 0.05, "claim": 0.3, "challenge": 1, "apologize": 0.5, "accept_apology": 1}
U32 = 0xFFFFFFFF


class Luck(PLAIN):
    """The same numbers as `Rng` of `frontend/packages/lab/src/rng.ts`, for everything that the
    engine draws."""

    def seed(self, seed: Any = 0, *_: Any) -> None:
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

    def __init__(self, seed: int) -> None:
        self.pick = PLAIN(seed)  # what the players do; the engine's chance is its own
        self.now = START
        self.tokens: dict[int, str] = {}
        self.asked: list[list[Any]] = []
        self.full: list[Any] = []
        self.tables = local.LocalTables()
        self.seen: dict[int, int] = {}  # each seat's last step

        luck = Luck(seed)
        given = 0

        def token(_: int = 16) -> str:
            nonlocal given
            given += 1
            return f"t{given}"

        random.Random = lambda *_: luck  # type: ignore[assignment,misc]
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

    def create(self) -> bool:
        pick = self.pick
        fmt = pick.choice(list(FORMATS))
        mode = pick.choice(["strict", "interactive"])
        people = pick.choice([1, 1, 2, FORMATS[fmt]])
        kinds = ["human"] * people
        while len(kinds) < FORMATS[fmt]:
            kinds.append(pick.choice(["bot", "client_bot", "client_bot"]))
        pick.shuffle(kinds)
        seats: list[dict[str, Any]] = []
        for i, kind in enumerate(kinds):
            seat: dict[str, Any] = {"kind": kind, "character": pick.choice(CHARACTERS)}
            if pick.random() < 0.5:
                seat["name"] = f" J{i} "
            if kind == "bot":
                seat |= {"bot_preset": pick.choice(PRESETS), "marker": "star"}
            if kind == "client_bot":
                seat["client_bot"] = "sheriff"
            seats.append(seat)
        scoring: dict[str, Any] = {"target": pick.choice([10, 15, 15, 20, 30])}
        scoring |= {"flor": pick.random() < 0.4, "early_fold": pick.choice([1, 2])}
        scoring |= {"falta": pick.choice(["rulebook", "leader", "match"])}
        scoring |= {"pica_pica": pick.choice(["sum", "difference"])}
        if pick.random() < 0.3:
            scoring["chains"] = pick.sample(CHAINS, pick.choice([1, 2, 3]))
        body = {"format": fmt, "mode": mode, "seats": seats}
        body["speed"] = pick.choice(["normal", "fast", "instant"])
        if pick.random() < 0.8:
            body["scoring"] = scoring
        if pick.random() < 0.5:
            body["team_names"] = ["Nosotros", "Ellos"]
        if fmt == "pica_pica" and mode == "strict" and people == 1 and pick.random() < 0.5:
            deck = pick.sample(range(40), 18)
            if pick.random() < 0.6:  # a flor each, which the deck hardly ever gives
                suits = [[10 * suit + n for n in pick.sample(range(10), 9)] for suit in range(4)]
                one, two = pick.sample(suits, 2)
                deck = [c for i in (0, 3, 6) for c in (*one[i : i + 3], *two[i : i + 3])]
            hands = [[deck[i : i + 3], deck[i + 3 : i + 6]] for i in (0, 6, 12)]
            body["deals"] = {"dealer": 1, "hands": hands[:2], "match_point": hands[2]}
        if pick.random() < 0.03:  # what can't be played
            seats.pop()
        made = self.ask("POST", "/api/games", body=body)
        if made is None:
            return False
        self.id, self.host = made["id"], made["host_token"]
        self.game: Any = self.tables.games[self.id]
        self.pages = {int(s): t for s, t in made["bot_tokens"].items()}
        self.people = [i for i, k in enumerate(kinds) if k == "human"]
        return True

    def at(self, rest: str = "") -> str:
        return f"/api/games/{self.id}{rest}"

    def join(self, seat: int) -> None:
        body = {"seat": seat, "name": self.pick.choice(["", "Ñandú"])}
        joined = self.ask("POST", self.at("/join"), body=body)
        if joined:
            self.tokens[seat] = joined["token"]
            self.seen.pop(seat, None)

    def look(self, seat: int) -> int | None:
        n = len(self.game.seats)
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

    def odd(self) -> None:
        """What a page shouldn't ask, or hardly ever."""
        pick = self.pick
        seat = pick.choice(self.people)
        token = self.tokens[seat]
        what = pick.randrange(10)
        if what == 0:
            self.ask("POST", self.at("/act"), body={"action": {"kind": "fold"}}, x_seat_token="no")  # noqa: S106
        elif what == 1:
            self.join(seat)
        elif what == 2:
            body = {"action": {"kind": pick.choice(["truco", "quiero", "challenge", "claim"])}}
            self.ask("POST", self.at("/act"), body=body, x_seat_token=token)
        elif what == 3:
            self.ask("POST", self.at("/bot"), body={"action": None}, x_seat_token=token)
        elif what == 4:
            self.ask("GET", self.at("/bot"), x_seat_token=token)
        elif what == 5:
            self.ask("GET", "/api/games/local.nobody")
        elif what == 6 and pick.random() < 0.3:
            self.ask("POST", self.at("/forfeit"), x_seat_token=token)
        elif what == 7 and pick.random() < 0.3:
            self.ask("POST", self.at("/end"), x_host_token=pick.choice([self.host, "no"]))
        elif what == 8:
            self.ask("POST", self.at(f"/seats/{seat}/reset"), x_host_token=self.host)
            if self.game.seats[seat].token is None:
                self.join(seat)
        elif what == 9 and self.pages:
            self.ask("GET", self.at("/bot"), x_seat_token=pick.choice(list(self.pages.values())))

    def signal(self) -> None:
        pick = self.pick
        seat = pick.choice(self.people)
        hand = self.game.match.hand
        if isinstance(hand, PicaPicaHand) and pick.random() < 0.8:
            inside = [s for s in self.people if s in hand.current.seats]  # else, 15.6
            seat = pick.choice(inside or self.people)
            if self.meddling:
                seat = pick.choice([s for s in self.people if s not in inside] or self.people)
        signal = pick.choice(list(Signal))
        target = pick.choice([None, (seat + 2) % len(self.game.seats), pick.randrange(6)])
        body = {"signal": signal, "spot": SPOTS[signal][0], "duration_ms": 400, "target": target}
        if pick.random() < 0.03:
            body["spot"] = "nose"
        body |= {"look": self.look(seat), "since": self.since(seat)}
        token = self.tokens[seat]
        self.ask("POST", self.at("/signal"), body=body, x_seat_token=token)

    def act(self, seat: int, daring: float) -> None:
        pick = self.pick
        legal = self.game.match.actions_for(seat)
        if legal[0].kind in ("declare", "son_buenas"):
            hand = self.game.match.hand
            contest = hand if isinstance(hand, Contest) else hand.current
            honest = [a for a in legal if a.number == local_tally(contest, seat)]
            action = pick.choice(honest if pick.random() < 0.6 else [legal[-1], pick.choice(legal)])
        else:
            action = pick.choices(legal, [ODDS.get(a.kind, daring) for a in legal])[0]
        sent: dict[str, Any] = {"kind": action.kind}
        if action.card:
            sent["card"] = {"number": action.card.number, "suit": action.card.suit}
        sent |= {k: v for k in ("number", "signal") if (v := getattr(action, k)) is not None}
        body = {"action": sent, "look": self.look(seat), "since": self.since(seat)}
        view = self.ask("POST", self.at("/act"), body=body, x_seat_token=self.tokens[seat])
        if view:
            self.seen[seat] = view["step"]

    def page_bot(self, seat: int, daring: float) -> None:
        """The page's bot, as `seatBots.ts` plays it: by the legal codes of its state."""
        pick, token = self.pick, self.pages[seat]
        state = self.ask("GET", self.at("/bot"), x_seat_token=token)
        while state and state["to_act"] == seat and state["legal"]:
            odds = [1 if c < 40 else 0.05 if c > 47 else daring for c in state["legal"]]
            code = pick.choices(state["legal"], odds)[0]
            code = None if pick.random() < 0.03 else 63 - 40 if pick.random() < 0.01 else code
            then = [t for t in self.pages.values() if t != token]
            body = {"action": code, "then": then}
            state = self.ask("POST", self.at("/bot"), body=body, x_seat_token=token)
            if state and state["next"]:
                state = state["next"]
                seat = state["seat"]
                token = self.pages[seat]

    def play(self) -> None:
        pick = self.pick
        for path in ("/api/bots/presets", "/api/games/scoring"):
            self.ask("GET", path)
        if not self.create():
            return
        for seat in self.people:
            self.poll(None)
            self.join(seat)
        daring = pick.choice([0.05, 0.1, 0.3])  # how much this table sings
        self.meddling = pick.random() < 0.3  # people make signals in the duels of others (15.6)
        match = self.game.match
        after = 0
        while after < 6 and len(self.asked) < 900:
            hand = match.hand
            after += self.game.finished
            if pick.random() < 0.02:
                self.odd()
            if pick.random() < 0.02:
                self.poll(None)
            often = 0.2 if self.meddling and isinstance(hand, PicaPicaHand) else 0.03
            if pick.random() < often and match.config.interactive:
                self.signal()
            able = [s for s in self.people if match.actions_for(s)]
            turn = hand.to_act if hand else None
            if self.game.finished or hand is None:
                # Somebody may claim, or the table deals.
                if able and pick.random() < 0.2:
                    self.act(pick.choice(able), daring)
                else:
                    self.poll(pick.choice(self.people))
            elif turn in self.pages:
                self.page_bot(turn, daring)
            elif able:
                self.act(
                    turn if turn in able and pick.random() < 0.8 else pick.choice(able), daring
                )
            else:
                self.poll(pick.choice(self.people))
        for seat in self.people:
            self.poll(seat)


def local_tally(contest: Contest, seat: int) -> int:
    from app.truco.envido import tally

    return tally(contest.dealt[seat])


def record(seed: int) -> tuple[dict[str, Any], set[str]]:
    table = Table(seed)
    table.play()
    game = {"seed": seed, "asked": table.asked}
    return game, found(game, table.full)


def record_full(seed: int, folder: Path) -> None:
    table = Table(seed)
    table.play()
    (folder / f"{seed}.json").write_text(json.dumps(table.full, ensure_ascii=False))


def found(game: dict[str, Any], full: list[Any]) -> set[str]:
    """What happened at a table, each thing by its mode and its format."""
    body = game["asked"][2][5]
    out = set()
    for (_, method, path, *_), (status, answer, _, logs) in zip(game["asked"], full, strict=True):
        out.add(f"{method} {path.split('/')[4:]} {status}")
        out |= {f"{e['event']} {e.get('kind')} {e.get('calls')} {e.get('upheld')}" for e in logs}
        if isinstance(answer, dict) and answer.get("result"):
            out.add(f"{answer['result']['kind']}")
            out |= {feat for p in answer["player_stats"] for feat in p["feats"]}
    return {f"{body['mode']} {what}" for what in out} | {f"{body['mode']} {body['format']}"}


def fewest(played: list[tuple[dict[str, Any], set[str]]]) -> list[tuple[dict[str, Any], set[str]]]:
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


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--matches", type=int, default=400)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--all", action="store_true", help="keep every table")
    parser.add_argument("--full", type=Path, help="write here every answer, and the requests")
    args = parser.parse_args()
    out = args.full / "golden.jsonl" if args.full else OUT
    out.parent.mkdir(parents=True, exist_ok=True)
    # A process per table: each one changes what chance is.
    with Pool(maxtasksperchild=1) as pool:
        played = pool.map(record, range(args.seed, args.seed + args.matches), chunksize=1)
        if not args.all:
            played = fewest(played)
        if args.full:
            pool.starmap(record_full, [(game["seed"], args.full) for game, _ in played], 1)
    lines = [json.dumps(game, ensure_ascii=False, separators=(",", ":")) for game, _ in played]
    out.write_text("\n".join(lines) + "\n")
    asked = sum(len(game["asked"]) for game, _ in played)
    print(f"{len(played)} tables, {asked} requests, {out.stat().st_size // 1000} kB in {out}")


if __name__ == "__main__":
    main()
