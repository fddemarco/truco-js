"""Truco's recorded tables (`golden_tables.py`): every format, mode and variant, with signals,
claims and apologies."""

from typing import Any

from app.truco.envido import tally
from app.truco.hand import Contest, PicaPicaHand
from app.truco.signals import SPOTS, Signal
from experiments.golden_tables import CHARACTERS, Table, main

FORMATS = {
    "rulebook": 6,
    "full_table": 6,
    "pairs": 4,
    "pairs_pica_pica": 4,
    "pica_pica": 2,
}
PRESETS = ["tidy", "envido-lover", "cautious", "bluffer", "thrifty"]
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


class TrucoTable(Table):
    game = "truco"

    def create(self) -> bool:
        pick = self.pick
        fmt = pick.choice(list(FORMATS))
        mode = pick.choice(["strict", "interactive"])
        people = pick.choice([1, 1, 2, FORMATS[fmt]])
        kinds = self.kinds(FORMATS[fmt], people)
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
        self.made(made, kinds)
        return True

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
            self.stop(token)
        elif what == 7 and pick.random() < 0.3:
            self.stop()
        elif what == 8:
            self.reset(seat)
        elif what == 9 and self.pages:
            self.ask("GET", self.at("/bot"), x_seat_token=pick.choice(list(self.pages.values())))

    def signal(self) -> None:
        pick = self.pick
        seat = pick.choice(self.people)
        hand = self.table.match.hand
        if isinstance(hand, PicaPicaHand) and pick.random() < 0.8:
            inside = [s for s in self.people if s in hand.current.seats]  # else, 15.6
            seat = pick.choice(inside or self.people)
            if self.meddling:
                seat = pick.choice([s for s in self.people if s not in inside] or self.people)
        signal = pick.choice(list(Signal))
        target = pick.choice([None, (seat + 2) % len(self.table.seats), pick.randrange(6)])
        body = {"signal": signal, "spot": SPOTS[signal][0], "duration_ms": 400, "target": target}
        if pick.random() < 0.03:
            body["spot"] = "nose"
        body |= {"look": self.look(seat), "since": self.since(seat)}
        token = self.tokens[seat]
        self.ask("POST", self.at("/signal"), body=body, x_seat_token=token)

    def act(self, seat: int, daring: float) -> None:
        pick = self.pick
        legal = self.table.match.actions_for(seat)
        if legal[0].kind in ("declare", "son_buenas"):
            hand = self.table.match.hand
            contest = hand if isinstance(hand, Contest) else hand.current
            honest = [a for a in legal if a.number == tally(contest.dealt[seat])]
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
        match = self.table.match
        after = 0
        while after < 6 and len(self.asked) < 900:
            hand = match.hand
            after += self.table.finished
            if pick.random() < 0.02:
                self.odd()
            if pick.random() < 0.02:
                self.poll(None)
            often = 0.2 if self.meddling and isinstance(hand, PicaPicaHand) else 0.03
            if pick.random() < often and match.config.interactive:
                self.signal()
            able = [s for s in self.people if match.actions_for(s)]
            turn = hand.to_act if hand else None
            if self.table.finished or hand is None:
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

    def found(self) -> set[str]:
        """Each move, feat or ending, in its mode, and the formats."""
        body = self.asked[2][5]
        out = set()
        for (_, method, path, *_), (status, answer, _, logs) in zip(
            self.asked, self.full, strict=True
        ):
            out.add(f"{method} {path.split('/')[4:]} {status}")
            out |= {
                f"{e['event']} {e.get('kind')} {e.get('calls')} {e.get('upheld')}" for e in logs
            }
            if isinstance(answer, dict) and answer.get("result"):
                out.add(f"{answer['result']['kind']}")
                out |= {feat for p in answer["player_stats"] for feat in p["feats"]}
        return {f"{body['mode']} {what}" for what in out} | {f"{body['mode']} {body['format']}"}


if __name__ == "__main__":
    main(TrucoTable)
