"""Chinchón's recorded tables (`golden_tables.py`): every deck, limit and option, with players who
cut soon and players who wait for a chinchón."""

from typing import Any

from experiments.golden_tables import Table, main

type Card = dict[str, Any]


class ChinchonTable(Table):
    game = "chinchon"
    matches = 150

    def options(self) -> dict[str, Any]:
        pick = self.pick
        return {
            "deck": pick.choice([40, 48, 50]),
            "limit": pick.choice([100, 101]),
            "minus_ten": pick.random() < 0.5,
            "rejoin": pick.random() < 0.6,
        }

    def create(self) -> bool:
        pick = self.pick
        players = pick.choice([2, 2, 3, 4])
        kinds = self.kinds(players, pick.choice([1, 1, 2, players]))
        body: dict[str, Any] = {"seats": self.seats(kinds)}
        body["speed"] = pick.choice(["normal", "fast", "instant"])
        if pick.random() < 0.8:
            body |= self.options()
        if pick.random() < 0.5:
            body["assisted"] = True
        # Everyone after a chinchón, or the others would cut before.
        self.patient = players == 2 and "bot" not in kinds and pick.random() < 0.6
        made = self.ask("POST", f"/api/{self.game}", body=body)
        self.made(made, kinds)
        return True

    def chase(self, view: dict[str, Any]) -> dict[str, Any]:
        """The move towards seven in a row of a suit."""
        moves = view["moves"]
        row = [n for n in range(1, 13) if view["deck"] > 40 or n not in (8, 9)]
        runs = [
            (s, row[i : i + 7])
            for s in ("sword", "club", "coin", "cup")
            for i in range(len(row) - 6)
        ]

        def fits(card: Card, run: tuple[str, list[int]]) -> bool:
            return card["suit"] == run[0] and card["number"] in run[1]

        run = max(runs, key=lambda r: sum(fits(c, r) for c in view["my_cards"]))
        if view["phase"] == "draw":
            return moves[1 if fits(view["pile"], run) else 0]
        done = [m for m in moves if m["chinchon"]]
        throws = [m for m in moves if m["kind"] == "discard"]
        return (done or sorted(throws, key=lambda m: fits(m["card"], run)))[0]

    def choose(self, view: dict[str, Any]) -> dict[str, Any]:
        moves = view["moves"]
        if self.patient:
            return self.chase(view)
        if view["hint"] and self.pick.random() < 0.5:
            return view["hint"]
        cuts = [m for m in moves if m["kind"] == "cut"]
        if cuts and self.pick.random() < 0.5:
            return min(cuts, key=lambda m: m["points"])
        loose = [m for m in moves if m["card"] in view["arrangement"]["loose"]]
        return self.pick.choice(loose if loose and self.pick.random() < 0.8 else moves)

    def send(self, seat: int, token: str, move: dict[str, Any]) -> None:
        body = {k: move[k] for k in ("kind", "source", "card") if move.get(k) is not None}
        body["since"] = self.since(seat)
        view = self.ask("POST", f"/api/{self.game}/{self.id}/play", body=body, x_seat_token=token)
        if view:
            self.seen[seat] = view["step"]

    def odd(self) -> None:
        """What a page shouldn't ask, or hardly ever."""
        pick = self.pick
        seat = pick.choice(self.people)
        token = self.tokens[seat]
        what = pick.randrange(8)
        if what < 3:  # a move that may well not be legal
            view = self.ask("GET", self.at(), x_seat_token=token)
            strange = [{"number": 1, "suit": "joker"}, {"number": 3, "suit": "joker"}]
            strange += [{"number": 8, "suit": "cup"}]
            card = pick.choice([*view["my_cards"], *view["pile_cards"][-2:], *strange])
            kind = pick.choice(["draw", "discard", "cut"])
            source = pick.choice([None, "stock", "pile"]) if kind == "draw" else None
            move = {"kind": kind, "card": card if kind != "draw" else None, "source": source}
            self.send(seat, pick.choice([token, token, token, "no"]), move)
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
        self.create()
        for seat in self.people:
            self.poll(None)
            self.join(seat)
        after = 0
        while after < 4 and len(self.asked) < 700:
            after += self.table.finished
            if pick.random() < 0.02:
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
            self.send(turn, token, self.choose(view))
        for seat in self.people:
            self.poll(seat)

    def found(self) -> set[str]:
        """Each thing that happens in a hand, and each answer, by how many play."""
        body = self.asked[0][5]
        out = {f"{k} {body.get(k)}" for k in ("deck", "limit", "minus_ten", "rejoin", "speed")}
        for (_, method, path, *_), (status, answer, _, logs) in zip(
            self.asked, self.full, strict=True
        ):
            out.add(f"{method} {path.split('/')[4:]} {status}")
            out |= {e["event"] for e in logs}
            if not isinstance(answer, dict):
                continue
            out |= {e["kind"] for e in answer.get("events", [])}
            last = answer.get("last_hand")
            if last:
                out |= {f"cut {last['cutter'] is not None}", f"chinchón {last['chinchon']}"}
                out |= {f"laid off {len(s['laid_off'])}" for s in last["seats"]}
                out |= {f"minus ten {s['points'] < 0}" for s in last["seats"]}
            out.add(f"no cut {answer.get('cut_blocked')}")
            if answer.get("hint"):
                out.add(f"hint {answer['hint']['kind']}")
        return {f"{len(body['seats'])} {what}" for what in out}


if __name__ == "__main__":
    main(ChinchonTable)
