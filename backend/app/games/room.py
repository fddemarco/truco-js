"""Rooms: where people gather before an online game, at the link the game will have.

Whoever creates the room is its host. Anyone with the link joins without choosing anything:
they get the first free place, so the teams fill in turns (places alternate between them), or
a bot's, or they wait outside the teams when every place has a person. The host picks what is
played, moves people, puts bots in free places and starts.

A room is a `TableGame` that deals nothing: it is stored, polled and dropped at its deadline
like any other (ADR 0002). When it starts, its game takes its place in the database under the
same id, and everyone keeps their token (`TableGame.successor`, ADR 0011); the game keeps the
room, so the same people can go back to it for another one (`again`).

Presence: someone who closes the page (`leave`) frees their place `LEAVE_GRACE_MS` later, so
a reload doesn't lose it; someone who only stopped asking (the phone is in another app,
sending the link) stays, shown as away. If the host leaves, the next person who came in is
the host.
"""

import random
import secrets
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any

import structlog

from app.games import platform, setup
from app.games.characters import CHARACTER_NAMES, Character
from app.games.platform import Conflict, Forbidden, GameError, NotFound, Seat, TableGame
from app.games.room_schemas import HostedBot, RoomBot, RoomSeatView, RoomStarted, RoomView
from app.games.schemas import GameCreate, GameOptions, SeatSetup
from app.games.session import GameSession
from app.games.table_schemas import GameKind
from app.truco.config import PLAYERS

log = structlog.get_logger("game")

MAX_MEMBERS = len(Character)  # everyone looks different
LEAVE_GRACE_MS = 8_000


@dataclass
class Member(Seat):
    id: str = ""
    place: int | None = None
    left_at: int | None = None  # when they closed the page, until seen again
    setup: SeatSetup | None = None  # a bot's, for its seat in the game


class Room(TableGame[RoomView]):
    game = GameKind.TRUCO
    seats: list[Member]  # type: ignore[assignment]  # everyone in the room, in join order

    def __init__(self, game_id: str, options: GameOptions, name: str, character: Any) -> None:
        setup.config(options)  # refuses what can't be played
        self.options = options
        self.host = ""
        super().__init__(game_id, [self._person(name, character, [])])
        self._settle()

    @property
    def places(self) -> int:
        return PLAYERS.get(self.options.format, 6)

    @property
    def people(self) -> list[Member]:
        return [m for m in self.seats if m.kind == "human"]

    # --- the table's hooks: nothing is dealt here ---------------------------------------

    @property
    def finished(self) -> bool:
        return False

    def _can_deal(self) -> bool:
        return False

    def wake_at(self) -> int | None:
        times = [m.left_at + LEAVE_GRACE_MS for m in self.seats if m.left_at is not None]
        return min([t for t in (super().wake_at(), *times) if t is not None], default=None)

    def _build_view(self, me: int | None, look: int | None, now: int) -> RoomView:
        return RoomView(
            id=self.id,
            version=self.version,
            server_ms=now,
            started=False,
            score=[],
            me=me,
            places=self.places,
            options=self.options,
            seats=[
                RoomSeatView(
                    seat=i,
                    id=m.id,
                    place=m.place,
                    host=m.id == self.host,
                    name=m.name,
                    character=m.character,
                    marker=m.marker,
                    kind=m.kind,
                    joined=True,
                    online=m.online(now),
                    bot=_bot_name(m.setup),
                )
                for i, m in enumerate(self.seats)
            ],
        )

    def _add_steps(self, view: RoomView, me: int | None, since: int | None) -> None:
        pass

    def join(self, seat: int, name: str = "", character: Character | None = None) -> str:
        raise Conflict("this is a room: join it with POST /api/rooms/{id}/join")

    def reset_seat(self, host_token: str, seat: int) -> RoomView:
        raise Conflict("the game hasn't started: the host can remove this player")

    # --- coming and going -----------------------------------------------------------------

    def enter(self, name: str, character: Character | None) -> str:
        """Someone with the link comes in; their token."""
        with self.lock:
            if len(self.people) >= MAX_MEMBERS:
                raise Conflict("the room is full")
            taken = [m.character for m in self.people]
            member = self._person(name, character, taken)
            for m in self.seats:
                if m.kind == "bot" and m.character == member.character:
                    self._rename_bot(m, taken)
            self.seats.append(member)
            log.info("room.joined", game_id=self.id, people=len(self.people))
            self._settle()
            self._touch()
            assert member.token is not None
            return member.token

    def leave(self, token: str) -> None:
        with self.lock:
            member = self.seats[self.seat_for(token)]
            member.left, member.left_at = True, platform.now_ms()
            self._touch()

    def _seen(self, token: str, look: int | None = None) -> int:
        seat = super()._seen(token)
        self.seats[seat].left_at = None
        return seat

    def check_away(self, now: int) -> None:
        """Those who closed the page and didn't come back are out."""
        with self.lock:
            gone = [
                m for m in self.seats if m.left_at is not None and now >= m.left_at + LEAVE_GRACE_MS
            ]
            for m in gone:
                self._drop(m)
            if gone:
                self._settle()
                self._touch()

    # --- what the host decides ------------------------------------------------------------

    def configure(self, token: str, options: GameOptions) -> RoomView:
        with self.lock:
            me = self._as_host(token)
            setup.config(options)
            self.options = options
            self._settle()
            return self._changed(me)

    def move(self, token: str, member: str, place: int) -> RoomView:
        """Put someone in a place; whoever was there takes theirs."""
        with self.lock:
            me = self._as_host(token)
            self._check_place(place)
            mover = self._member(member)
            other = self._at(place)
            if other is not None:
                other.place = mover.place
                if other.place is None and other.kind == "bot":
                    self.seats.remove(other)
            mover.place = place
            self._settle()
            return self._changed(me)

    def shuffle(self, token: str, rng: random.Random | None = None) -> RoomView:
        """Teams at random, with as many people in each as can be; bots take what is left."""
        rng = rng or random.SystemRandom()
        with self.lock:
            me = self._as_host(token)
            first = rng.randrange(2)
            order = [p ^ first for p in range(self.places)]  # the teams in turns
            people, bots = self.people, [m for m in self.seats if m.kind == "bot"]
            rng.shuffle(people)
            rng.shuffle(bots)
            everyone = [*people, *bots]
            for i, m in enumerate(everyone):
                m.place = order[i] if i < len(order) else None
            self._settle()
            return self._changed(me)

    def set_bots(self, token: str, bots: Sequence[RoomBot]) -> RoomView:
        """Put these bots in their places: free ones, or another bot's."""
        with self.lock:
            me = self._as_host(token)
            self._seat_bots(bots)
            return self._changed(me)

    def remove(self, token: str, member: str) -> RoomView:
        """Take a bot away, or a person out of the room (their token stops working)."""
        with self.lock:
            me = self._as_host(token)
            target = self._member(member)
            if target.id == self.host:
                raise GameError("the host can't be removed")
            self._drop(target)
            log.info("room.removed", game_id=self.id, kind=target.kind)
            self._settle()
            # The list moved: find the host again.
            me = self.seat_for(token)
            return self._changed(me)

    def start(self, token: str, bots: Sequence[RoomBot] = ()) -> RoomStarted:
        """Start the game, with `bots` in the free places. Everyone waiting stays out."""
        with self.lock:
            self._as_host(token)
            self._seat_bots(bots)
            seated = [self._at(p) for p in range(self.places)]
            players = [m for m in seated if m is not None]
            if len(players) < self.places:
                raise GameError("there are free places")
            body = GameCreate(
                **self.options.model_dump(), seats=[self._seat_setup(m) for m in players]
            )
            table = setup.seats(body)
            for seat, m in zip(table, players, strict=True):
                seat.token, seat.last_seen_ms, seat.left = m.token, m.last_seen_ms, m.left
            game = GameSession(
                self.id,
                setup.config(self.options),
                table,
                team_names=setup.team_names(self.options),
                speed=self.options.speed,
            )
            # The clients drop views older than theirs, and steps are kept by their index.
            game.version, game._next_step = self.version, self._next_step
            game.room = self
            game._begin()
            game._touch()
            self.successor = game
            log.info("room.started", game_id=self.id, people=len(self.people))
            return started(game, token)

    # --- internals ------------------------------------------------------------------------

    def _person(self, name: str, character: Character | None, taken: list[Character]) -> Member:
        if character is None or character in taken:
            character = random.choice([c for c in Character if c not in taken])
        member = Member(
            "human",
            name.strip(),
            character,
            token=secrets.token_urlsafe(16),
            last_seen_ms=platform.now_ms(),
            id=secrets.token_urlsafe(6),
        )
        if not self.host:
            self.host = member.id
        return member

    def _as_host(self, token: str) -> int:
        me = self._seen(token)
        if self.seats[me].id != self.host:
            raise Forbidden("only the host can do this")
        return me

    def _changed(self, me: int) -> RoomView:
        self._touch()
        return self._view(me, None, None)

    def _check_place(self, place: int) -> None:
        if place >= self.places:
            raise GameError(f"this game has {self.places} places")

    def _member(self, member: str) -> Member:
        for m in self.seats:
            if m.id == member:
                return m
        raise NotFound("they aren't in the room any more")

    def _at(self, place: int) -> Member | None:
        return next((m for m in self.seats if m.place == place), None)

    def _drop(self, member: Member) -> None:
        self.seats.remove(member)
        if member.id == self.host:
            self.host = self.people[0].id if self.people else ""

    def _settle(self) -> None:
        """Keep everyone in a place that exists: people who have none take the first free one,
        or a bot's, or wait."""
        for m in list(self.seats):
            if m.place is None or m.place >= self.places:
                m.place = None
                if m.kind == "bot":
                    self.seats.remove(m)
        for m in self.people:
            if m.place is not None:
                continue
            at = [self._at(p) for p in range(self.places)]
            free = next((p for p, who in enumerate(at) if who is None), None)
            if free is None:
                free = next(
                    (p for p, w in enumerate(at) if w is not None and w.kind == "bot"), None
                )
                if free is None:
                    return
                bot = at[free]
                assert bot is not None
                self.seats.remove(bot)
            m.place = free

    def _seat_bots(self, bots: Sequence[RoomBot]) -> None:
        for wanted in bots:
            self._check_place(wanted.place)
            settings = setup.check_bot(wanted)
            there = self._at(wanted.place)
            if there is not None and there.kind == "human":
                continue  # they came in while the host was choosing
            if there is not None:
                self.seats.remove(there)
            taken = [m.character for m in self.seats]
            character = wanted.character
            if character is None or character in taken:
                character = random.choice([c for c in Character if c not in taken])
            bot = Member(
                "bot",
                wanted.name.strip() or CHARACTER_NAMES[character],
                character,
                bot=settings,
                client_bot=wanted.client_bot if wanted.kind == "client_bot" else None,
                marker=wanted.marker,
                id=secrets.token_urlsafe(6),
                place=wanted.place,
                setup=SeatSetup.model_validate(wanted.model_dump(exclude={"place"})),
            )
            self.seats.append(bot)

    def _rename_bot(self, bot: Member, taken: list[Character]) -> None:
        """A person came in with this bot's character: it takes another."""
        used = {*taken, *(m.character for m in self.seats)}
        free = [c for c in Character if c not in used]
        if bot.name == CHARACTER_NAMES[bot.character]:
            bot.name = CHARACTER_NAMES[free[0]]
        bot.character = free[0]

    def _seat_setup(self, m: Member) -> SeatSetup:
        base = m.setup or SeatSetup.model_validate({"kind": "human"})
        return base.model_copy(update={"name": m.name, "character": m.character})


def _bot_name(setup: SeatSetup | None) -> str | None:
    if setup is None:
        return None
    return setup.client_bot if setup.kind == "client_bot" else f"preset:{setup.bot_preset or ''}"


def _room_of(game: TableGame[Any], token: str) -> tuple[Room, int]:
    """The room a game came from, and which of its people `token` is."""
    if not isinstance(game.room, Room):
        raise NotFound("this game has no room")
    return game.room, game.room.seat_for(token)


def started(game: TableGame[Any], token: str) -> RoomStarted:
    """What the host's browser needs to run the game: the answer to starting it, and to asking
    again after a reload."""
    if isinstance(game, Room):
        raise Conflict("the game hasn't started")
    room, me = _room_of(game, token)
    if room.seats[me].id != room.host:
        raise Forbidden("only the host can do this")
    return RoomStarted(
        host_token=game.host_token,
        bots={
            i: HostedBot(token=s.token, name=s.client_bot)
            for i, s in enumerate(game.seats)
            if s.client_bot and s.token
        },
    )


def again(game: TableGame[Any], token: str) -> RoomView:
    """Once a game is over, anyone who was in its room takes everybody back to it."""
    if isinstance(game, Room):  # someone else did
        return game.view(token)
    room, me = _room_of(game, token)
    if not game.finished:
        raise GameError("the game isn't over")
    now = platform.now_ms()
    for m in room.people:
        seat = next((s for s in game.seats if s.token == m.token), None)
        if seat is not None:
            m.last_seen_ms = seat.last_seen_ms
            m.left, m.left_at = seat.left, now if seat.left else None
    if not any(m.id == room.host and m.online(now) for m in room.people):
        room.host = room.seats[me].id  # whoever is still here runs the next one
    room.version, room._next_step = game.version, game.next_step
    room.lobby_until = None  # the registry gives it a new one
    room._touch()
    game.successor = room
    log.info("room.reopened", game_id=game.id, people=len(room.people))
    return room.view(token)
