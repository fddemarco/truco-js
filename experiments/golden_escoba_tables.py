"""Escoba's recorded tables (`golden_tables.py`): every format and target, with hints or not."""

from typing import Any

from experiments.golden_tables import CHARACTERS, Table, main

FORMATS = {"pairs": 4, "heads_up": 2, "three": 3, "four": 4}


class EscobaTable(Table):
    game = "escoba"
    matches = 100

    def create(self) -> bool:
        pick = self.pick
        fmt = pick.choice(list(FORMATS))
        kinds = self.kinds(FORMATS[fmt], pick.choice([1, 1, 2, FORMATS[fmt]]))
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
        body: dict[str, Any] = {"format": fmt, "seats": seats}
        body["speed"] = pick.choice(["normal", "fast", "instant"])
        if pick.random() < 0.8:
            body["target"] = pick.choice([15, 15, 21, 30])
        if pick.random() < 0.5:
            body["assisted"] = True
        if pick.random() < 0.03:  # what can't be played
            seats.append(seats[0]) if len(seats) < 4 else seats.pop()
        made = self.ask("POST", "/api/escoba", body=body)
        if made is not None:
            self.made(made, kinds)
        return made is not None

    def throw(self, seat: int, token: str, view: dict[str, Any]) -> None:
        """One of the legal moves, and most times the one that lifts the most."""
        moves = view["moves"]
        move = self.pick.choice(moves)
        if self.pick.random() < 0.5:
            move = view["hint"] or max(moves, key=lambda m: len(m["take"]))
        take = self.pick.sample(move["take"], len(move["take"]))  # touched in any order
        self.send(seat, token, move["card"], take)

    def send(self, seat: int, token: str, card: Any, take: list[Any]) -> None:
        body = {"card": card, "take": take, "since": self.since(seat)}
        view = self.ask("POST", f"/api/escoba/{self.id}/play", body=body, x_seat_token=token)
        if view:
            self.seen[seat] = view["step"]

    def odd(self) -> None:
        """What a page shouldn't ask, or hardly ever."""
        pick = self.pick
        seat = pick.choice(self.people)
        token = self.tokens[seat]
        hand = self.table.match.hand
        what = pick.randrange(8)
        if what < 3:  # a move that may well not be legal
            cards = [
                {"number": c.number, "suit": str(c.suit)} for c in (hand.table if hand else [])
            ]
            mine = (
                [{"number": c.number, "suit": str(c.suit)} for c in hand.hands[seat]]
                if hand
                else []
            )
            card = pick.choice([*mine, *mine, {"number": 8, "suit": "cup"}, *cards])
            take = pick.choices(cards, k=pick.choice([0, 1, 2, 2])) if cards else []
            self.send(seat, pick.choice([token, token, token, "no"]), card, take)
        elif what == 3:
            self.join(seat)
        elif what == 4:
            self.ask("GET", "/api/games/local.nobody")
        elif what == 5 and pick.random() < 0.3:
            self.stop(token)
        elif what == 6 and pick.random() < 0.3:
            self.stop()
        elif what == 7:
            self.reset(seat)

    def play(self) -> None:
        pick = self.pick
        if not self.create():
            return
        for seat in self.people:
            self.poll(None)
            self.join(seat)
        after = 0
        while after < 4 and len(self.asked) < 900:
            after += self.table.finished
            if pick.random() < 0.03:
                self.odd()
            if pick.random() < 0.02:
                self.poll(None)
            hand = self.table.match.hand
            turn = hand.to_act if hand and not self.table.finished else None
            if turn is None or pick.random() < 0.1:
                self.poll(pick.choice(self.people))
                continue
            token = self.pages.get(turn) or self.tokens[turn]
            since = {"since": self.since(turn)} if turn in self.people else None
            view = self.ask("GET", self.at(), since, x_seat_token=token)
            self.throw(turn, token, view)
        for seat in self.people:
            self.poll(seat)

    def found(self) -> set[str]:
        """Each thing that happens in a hand, and each answer, in its format."""
        body = self.asked[0][5]
        out = {f"target {body.get('target')}", f"{body['speed']} {body.get('assisted')}"}
        for (_, method, path, *_), (status, answer, _, logs) in zip(
            self.asked, self.full, strict=True
        ):
            out.add(f"{method} {path.split('/')[4:]} {status}")
            out |= {e["event"] for e in logs}
            if not isinstance(answer, dict):
                continue
            out |= {e["kind"] for e in answer.get("events", [])}
            for count in answer.get("last_count") or []:
                out |= {f"{k} {bool(v)}" for k, v in count.items()}
            out |= {f"all the points {n > 0}" for n in answer.get("full_hands", [])}
            out.add(f"lifts {max((len(m['take']) for m in answer.get('moves', [])), default=0)}")
        return {f"{body['format']} {what}" for what in out}


if __name__ == "__main__":
    main(EscobaTable)
