"""Running games, stored in the database and nothing else: every request loads its game, acts
and saves it back (`run`), so any number of short-lived server instances (serverless) can
serve the same table.

- A game is a pickled `TableGame` (any game: truco's `GameSession`, ...) in `GameRecord`,
  with its `game` kind; its steps are pickled one per row in
  `GameStep`, and a request loads only the ones its view can need (after `since`, or from
  the step before the current mano's deal).
- Saves are optimistic: a save lands only on the `revision` it loaded. If another request
  saved meanwhile, the whole request runs again on the fresh game (moves are checked
  against the table as it is then), up to `SAVE_ATTEMPTS` times.
- There is no clock: the table deals when a request (clients poll) finds `deal_at` passed.
- A seat's presence stamp only costs a write once it moved `PRESENCE_SAVE_MS`.
- A seat turning to another player (`look`) costs a write: the table shows where each
  player is looking.
- Presence and looks are saved on the loaded revision without moving it, and never retried:
  a move saved meanwhile wins (the stamp comes again with the seat's next poll), and a move
  never has to run again because a poll stamped a seat while it was being made.
- Idle and finished games are swept when a game is created (`sweep`); past `MAX_LIVE_GAMES`
  unfinished ones, no game is created (`Full`).
- An online game whose seats aren't all taken `LOBBY_TTL_S` after it was created is dropped:
  the first request after that answers 404 (`lobby_expired`), so everyone in its lobby,
  the host too, leaves it; `sweep` drops the ones nobody asks for. The view's `lobby_until`
  lets the lobby count down.
- A room (app/games/room.py) is a stored game too: when it starts, the game takes its row
  (`TableGame.successor`), so its link, its people's tokens and the count of steps go on.
- Conditional polls (`peek`): a row keeps `view_rev`, bumped by every save that changes
  what any viewer sees (presence alone doesn't), and `wake_at`, the table's next moment of
  its own (`TableGame.wake_at`). A poll that already has the view of `view_rev`, before
  `wake_at`, reads those two numbers and nothing else (304, app/routers/games.py); `run`
  says which `view_rev` its answer shows through `Seen`.
- A game keeps its creator (a keyed hash of their address, app/ratelimit.py). One creator may
  have `MAX_GAMES_PER_CREATOR` games open at once (`TooMany`): unfinished, and saved in the
  last `OPEN_GAME_IDLE_S` (every table that is played or polled saves at least every few
  seconds, so a game left behind stops counting soon, long before it is swept).

Rows are pickles signed with STATE_KEY (app/signing.py) and unpickled only if the signature
matches, so whoever can write the database still can't run code here. A row that doesn't
verify or load drops its game.
"""

import secrets
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any

import structlog
from sqlalchemy import and_, func, or_, update
from sqlmodel import Session, col, delete, select

from app.db import get_engine
from app.games.platform import Conflict, GameError, NotFound, TableGame, now_ms
from app.models import GameRecord, GameStep
from app.signing import seal, unseal

log = structlog.get_logger("game")

IDLE_TTL_S = 6 * 3600  # a game nobody saved for this long is dropped
FINISHED_TTL_S = 3600  # a finished one, sooner
SAVE_ATTEMPTS = 3
PRESENCE_SAVE_MS = 3000  # under the app's full polls (every 6 s), so each of them is saved
MAX_LIVE_GAMES = 500  # unfinished games at once, so a flood can't fill the database
MAX_GAMES_PER_CREATOR = 3  # open games one address may have at once
OPEN_GAME_IDLE_S = 600  # a game nobody saved for this long no longer counts as open
LOBBY_TTL_S = 300  # the time to take every seat of a new online game


LOBBY_EXPIRED = "lobby_expired"  # the 404's detail for a game whose seats didn't fill in time


class Full(GameError):
    """Too many games are running to start another (HTTP 503)."""


class TooMany(GameError):
    """This creator has `MAX_GAMES_PER_CREATOR` games open already (HTTP 429)."""


@dataclass
class Seen:
    """What `run` tells its caller: the `view_rev` its answer shows."""

    view_rev: int = -1


@dataclass
class _Loaded:
    game: TableGame[Any]
    revision: int
    view_rev: int
    version: int  # the game's, as loaded
    next_step: int  # steps from here on are new
    seen: list[int]  # each seat's presence stamp, as loaded
    looks: list[int | None]  # each seat's look, as loaded
    was_started: bool

    def dirty(self) -> bool:
        return self.changed() or self.stamped()

    def changed(self) -> bool:
        """The game itself changed: a move, a deal, a seat taken or freed."""
        game = self.game
        return game.version != self.version or game.next_step != self.next_step

    def stamped(self) -> bool:
        """Only presence or looks changed, enough to be worth a write."""
        game = self.game
        if [s.look for s in game.seats] != self.looks:
            return True  # someone turned to another player (shown to the table)
        return any(
            s.last_seen_ms - before >= PRESENCE_SAVE_MS
            for s, before in zip(game.seats, self.seen, strict=True)
        )


def create[G: TableGame[Any]](make: Callable[[str], G], creator: str | None = None) -> G:
    """Store a new game: `make` builds it with the id given (any game). Sweeps idle games
    first; raises `Full` past `MAX_LIVE_GAMES` unfinished ones, and `TooMany` when `creator`
    has `MAX_GAMES_PER_CREATOR` open."""
    sweep()
    game = make(secrets.token_urlsafe(6))
    # The game's deadline is on the table's clock (now_ms), the row's on the database's.
    game.lobby_until = now_ms() + LOBBY_TTL_S * 1000
    lobby_until = datetime.now(UTC) + timedelta(seconds=LOBBY_TTL_S)
    with Session(get_engine()) as db:
        live = db.exec(
            select(func.count()).select_from(GameRecord).where(col(GameRecord.finished).is_(False))
        ).one()
        if live >= MAX_LIVE_GAMES:
            log.warning("game.full", live=live)
            raise Full("too many games are running, try again later")
        record = GameRecord(
            id=game.id,
            game=str(game.game),
            state=seal(game),
            finished=False,
            creator=creator,
            lobby_until=lobby_until,
            view_rev=1,
            wake_at=game.wake_at(),
        )
        db.add(record)
        db.commit()
        # Written before it is counted (as the rate limits do), so parallel requests can't all
        # pass on the same count; a refused game is taken back.
        if creator is not None and open_games(db, creator) > MAX_GAMES_PER_CREATOR:
            db.delete(record)
            db.commit()
            log.warning("game.too_many", limit=MAX_GAMES_PER_CREATOR)
            raise TooMany(
                f"you have {MAX_GAMES_PER_CREATOR} games open already: finish or leave one "
                f"(a game left behind stops counting {OPEN_GAME_IDLE_S // 60} minutes later)"
            )
    log.info(
        "game.created",
        game_id=game.id,
        game=str(game.game),
        humans=sum(s.kind == "human" for s in game.seats),
        bots=sum(s.kind == "bot" for s in game.seats),
    )
    return game


def open_games(db: Session, creator: str) -> int:
    """The creator's open games: unfinished, and saved in the last `OPEN_GAME_IDLE_S`."""
    since = datetime.now(UTC) - timedelta(seconds=OPEN_GAME_IDLE_S)
    return db.exec(
        select(func.count())
        .select_from(GameRecord)
        .where(
            col(GameRecord.creator) == creator,
            col(GameRecord.finished).is_(False),
            col(GameRecord.updated_at) >= since,
        )
    ).one()


def peek(game_id: str) -> int | None:
    """The game's `view_rev` if nothing is due at the table (before its `wake_at`), read
    without loading the game: a conditional poll's whole read, a few bytes where loading a
    table reads its state (tens of KB). None: unknown game, something due, or a row from
    before conditional polls (`view_rev` 0), all answered by loading it."""
    with Session(get_engine()) as db:
        row = db.exec(
            select(GameRecord.view_rev, GameRecord.wake_at).where(GameRecord.id == game_id)
        ).first()
    if row is None:
        return None
    view_rev, wake_at = row
    if view_rev < 1 or (wake_at is not None and now_ms() >= wake_at):
        return None
    return view_rev


def run[T](
    game_id: str,
    fn: Callable[[TableGame[Any]], T],
    since: int | None = None,
    seen: Seen | None = None,
) -> T:
    """Load the game (with the steps after `since`), end the wait for a player who left if it
    is over, deal if due, call `fn` and save what changed. Raises `NotFound`, `fn`'s errors,
    or `Conflict` if the table kept changing under this request. `seen` gets the `view_rev`
    the answer shows."""
    for attempt in range(SAVE_ATTEMPTS):
        with Session(get_engine()) as db:
            loaded = _load(db, game_id, since)
            if loaded is None:
                raise NotFound("Game not found")
            game = loaded.game
            now = now_ms()
            if not game.started and game.lobby_until is not None and now >= game.lobby_until:
                log.info("game.lobby_expired", game_id=game_id)
                _delete(db, [game_id])
                db.commit()
                raise NotFound(LOBBY_EXPIRED)
            game.check_away(now)
            game.tick(now)
            try:
                result = fn(game)
                if game.successor is not None:
                    # The room became its game, or the other way: this row holds it from now on.
                    loaded.game, game.successor = game.successor, None
                    if not loaded.game.started:
                        loaded.game.lobby_until = now + LOBBY_TTL_S * 1000
            except Exception:
                # A refused move changes nothing, but a deal the tick made is kept.
                if loaded.dirty():
                    _save(db, loaded)
                raise
            if not loaded.changed():
                view_rev = loaded.view_rev
                if loaded.stamped():
                    # Lost to a move saved meanwhile: nothing to redo (and the answer shows
                    # the table before it, `view_rev` as loaded).
                    view_rev = _save(db, loaded) or view_rev
                if seen is not None:
                    seen.view_rev = view_rev
                return result
            view_rev = _save(db, loaded)
            if view_rev is not None:
                if seen is not None:
                    seen.view_rev = view_rev
                return result
        log.info("game.save_conflict", game_id=game_id, attempt=attempt + 1)
    raise Conflict("the table changed meanwhile, try again")


def _load(db: Session, game_id: str, since: int | None) -> _Loaded | None:
    record = db.get(GameRecord, game_id)
    if record is None:
        return None
    try:
        game = unseal(record.state)
        if not isinstance(game, TableGame):
            raise TypeError(type(game).__name__)
        if since is not None:
            first = since + 1
        elif game.deal_step is not None:
            first = max(game.deal_step - 1, 0)  # the table before the deal is the replay's base
        else:
            first = game.next_step
        rows = db.exec(
            select(GameStep.state)
            .where(GameStep.game_id == game_id, GameStep.index >= first)
            .order_by(col(GameStep.index))
        ).all()
        game.steps = [unseal(row) for row in rows]
    except Exception:
        log.exception("game.restore_failed", game_id=game_id)
        _delete(db, [game_id])
        db.commit()
        return None
    return _Loaded(
        game=game,
        revision=record.revision,
        view_rev=record.view_rev,
        version=game.version,
        next_step=game.next_step,
        seen=[s.last_seen_ms for s in game.seats],
        looks=[s.look for s in game.seats],
        was_started=game.started,
    )


def _save(db: Session, loaded: _Loaded) -> int | None:
    """Save the game if nobody did since it was loaded, answering its `view_rev`; None if
    someone did. A save of presence or looks alone keeps the revision, so a move loaded
    before it still saves; presence alone keeps `view_rev` too (no viewer needs it at once:
    a seat shows as away 20 s after its last stamp)."""
    game = loaded.game
    with game.lock:
        state = seal(game)
        started = game.started
        wake_at = game.wake_at()
        shown = loaded.changed() or [s.look for s in game.seats] != loaded.looks
        steps = [s for s in game.steps if s.index >= loaded.next_step]
        finished = game.finished
        keep_from = game.previous_deal_step
    # A game that went back to its room has a new deadline, on the database's clock.
    reopened = not started and loaded.was_started
    deadline = datetime.now(UTC) + timedelta(seconds=LOBBY_TTL_S)
    lobby = {"lobby_until": deadline if reopened else None} if started or reopened else {}
    revision = loaded.revision + 1 if loaded.changed() else loaded.revision
    view_rev = col(GameRecord.view_rev) + 1 if shown else col(GameRecord.view_rev)
    saved = db.exec(
        update(GameRecord)
        .where(col(GameRecord.id) == game.id, col(GameRecord.revision) == loaded.revision)
        .values(
            state=state,
            revision=revision,
            finished=finished,
            updated_at=datetime.now(UTC),
            view_rev=view_rev,
            wake_at=wake_at,
            **lobby,
        )
        .returning(col(GameRecord.view_rev))
    ).first()
    if saved is None:
        db.rollback()
        return None
    for step in steps:
        db.add(GameStep(game_id=game.id, index=step.index, state=seal(step)))
    if steps and keep_from is not None:
        # Steps older than the last mano are never asked for again.
        db.exec(
            delete(GameStep).where(
                col(GameStep.game_id) == game.id, col(GameStep.index) < keep_from - 1
            )
        )
    db.commit()
    return saved[0]


def sweep() -> list[str]:
    """Drop the games nobody saved for a while (finished ones sooner) and the ones whose seats
    didn't fill in time, with their steps."""
    wall = datetime.now(UTC)
    with Session(get_engine()) as db:
        gone = list(
            db.exec(
                select(GameRecord.id).where(
                    or_(
                        col(GameRecord.updated_at) < wall - timedelta(seconds=IDLE_TTL_S),
                        col(GameRecord.lobby_until) < wall,
                        and_(
                            col(GameRecord.finished),
                            col(GameRecord.updated_at) < wall - timedelta(seconds=FINISHED_TTL_S),
                        ),
                    )
                )
            ).all()
        )
        if gone:
            _delete(db, gone)
            db.commit()
            log.info("game.swept", count=len(gone))
    return gone


def _delete(db: Session, game_ids: list[str]) -> None:
    db.exec(delete(GameStep).where(col(GameStep.game_id).in_(game_ids)))
    db.exec(delete(GameRecord).where(col(GameRecord.id).in_(game_ids)))
