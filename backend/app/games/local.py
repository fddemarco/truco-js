"""Offline games: the API's game routes answered inside the browser, for tables where every
human plays on this device. The frontend runs this module in Pyodide (a Web Worker,
`frontend/src/lib/local/`) and sends it the requests its API client would send the server
(`LocalTables.request`); the answers are the same JSON, so the table, the polling and the
client-side bots work unchanged and the rules are this codebase's, not a port.

Games live in this process's memory, like `registry.run` without the database: each request
deals if `deal_at` has passed, calls into the game and keeps only the steps a view can still
need. `dump` and `restore` pickle a game (with its steps) so the page can keep it across a
reload. No web, database or signing imports: only the engine, the game session and pydantic.
"""

import base64
import json
import pickle
import re
import secrets
from collections.abc import Callable
from typing import Any

from pydantic import BaseModel, TypeAdapter, ValidationError

from app.bots.settings import PRESETS, BotPreset, BotSettings
from app.escoba.game import Config as EscobaConfig
from app.games import setup
from app.games.chancho.schemas import ChanchoCreate, ChanchoPlay
from app.games.chancho.session import ChanchoSession
from app.games.chancho.session import config as chancho_config
from app.games.chancho.session import seats as chancho_seats
from app.games.characters import Character, Marker
from app.games.chinchon.schemas import ChinchonCreate, ChinchonPlay
from app.games.chinchon.session import ChinchonSession
from app.games.chinchon.session import config as chinchon_config
from app.games.chinchon.session import seats as chinchon_seats
from app.games.escoba.schemas import EscobaCreate, EscobaPlay
from app.games.escoba.session import EscobaSession
from app.games.escoba.session import seats as escoba_seats
from app.games.platform import (
    Conflict,
    Forbidden,
    GameError,
    NotFound,
    Step,
    TableGame,
    as_kind,
    now_ms,
)
from app.games.schemas import (
    ActRequest,
    BotMove,
    GameCreate,
    GameCreated,
    Joined,
    JoinRequest,
    SenaRequest,
)
from app.games.session import GameSession
from app.games.views import to_action

# Game ids the browser answers itself: the server's are URL-safe base64, which has no dot.
PREFIX = "local."


class SavedBotIn(BaseModel):
    """A bot saved on the server, sent along by the page (offline, the server can't be
    asked)."""

    name: str
    character: Character | None = None
    marker: Marker | None = None
    settings: BotSettings


class LocalCreate(GameCreate):
    saved_bots: dict[int, SavedBotIn] = {}


_PRESETS = TypeAdapter(list[BotPreset])
type Answer = tuple[int, Any]


def _error(status: int, detail: Any) -> Answer:
    return status, {"detail": detail}


def _int(value: str | None) -> int | None:
    return None if value in (None, "", "null") else int(value)  # type: ignore[arg-type]


class LocalTables:
    """The games of this browser tab, by id."""

    def __init__(self) -> None:
        self.games: dict[str, TableGame[Any]] = {}

    # --- the requests the API client sends -------------------------------------------

    def request(
        self,
        method: str,
        path: str,
        query: dict[str, str] | str | None = None,
        headers: dict[str, str] | str | None = None,
        body: str | None = None,
    ) -> str:
        """One API request; returns `{"status", "body", "changed"}` as JSON. `changed` is the
        game whose state moved (to save it with `dump`), else null. The worker passes `query`
        and `headers` as JSON objects in strings."""
        params: dict[str, str] = (json.loads(query) if isinstance(query, str) else query) or {}
        raw: dict[str, str] = (json.loads(headers) if isinstance(headers, str) else headers) or {}
        headers = {k.lower(): v for k, v in raw.items()}
        payload = json.loads(body) if body else None
        try:
            status, out, changed = self._route(method.upper(), path, params, headers, payload)
        except ValidationError as e:
            status, out, changed = 422, {"detail": e.errors(include_url=False)}, None
        except (ValueError, KeyError) as e:
            status, out, changed = 422, {"detail": str(e)}, None
        if isinstance(out, BaseModel):
            out = out.model_dump(mode="json")
        return json.dumps({"status": status, "body": out, "changed": changed})

    def _route(
        self, method: str, path: str, query: dict[str, str], headers: dict[str, str], body: Any
    ) -> tuple[int, Any, str | None]:
        if method == "GET" and path == "/api/bots/presets":
            return 200, _PRESETS.dump_python(PRESETS, mode="json"), None
        if method == "GET" and path == "/api/games/scoring":
            return 200, setup.scoring_info(), None
        if method == "GET" and path == "/api/games/party/modifiers":
            return 200, [m.model_dump(mode="json") for m in setup.party_catalogue()], None
        if method == "POST" and path == "/api/games":
            status, out = self._create(LocalCreate.model_validate(body))
            changed = out.id if isinstance(out, GameCreated) else None
            return status, out, changed
        if method == "POST" and path == "/api/escoba":
            status, out = self._create_escoba(EscobaCreate.model_validate(body))
            changed = out.id if isinstance(out, GameCreated) else None
            return status, out, changed
        if method == "POST" and path == "/api/chinchon":
            status, out = self._create_chinchon(ChinchonCreate.model_validate(body))
            changed = out.id if isinstance(out, GameCreated) else None
            return status, out, changed
        if method == "POST" and path == "/api/chancho":
            status, out = self._create_chancho(ChanchoCreate.model_validate(body))
            changed = out.id if isinstance(out, GameCreated) else None
            return status, out, changed
        token = headers.get("x-seat-token")
        v = re.fullmatch(r"/api/chancho/([^/]+)/play", path)
        if method == "POST" and v:
            move_v = ChanchoPlay.model_validate(body)
            if not token:
                raise ValueError("X-Seat-Token header required")
            chancho_token = token
            status, out, changed = self._run(
                v.group(1), lambda g: as_kind(g, ChanchoSession).play(chancho_token, move_v)
            )
            return status, out, v.group(1) if changed else None
        c = re.fullmatch(r"/api/chinchon/([^/]+)/play", path)
        if method == "POST" and c:
            play = ChinchonPlay.model_validate(body)
            if not token:
                raise ValueError("X-Seat-Token header required")
            chinchon_token = token
            status, out, changed = self._run(
                c.group(1), lambda g: as_kind(g, ChinchonSession).play(chinchon_token, play)
            )
            return status, out, c.group(1) if changed else None
        e = re.fullmatch(r"/api/escoba/([^/]+)/play", path)
        if method == "POST" and e:
            move = EscobaPlay.model_validate(body)
            if not token:
                raise ValueError("X-Seat-Token header required")
            seat_token = token
            status, out, changed = self._run(
                e.group(1),
                lambda g: as_kind(g, EscobaSession).play(
                    seat_token, move.card, move.take, move.since
                ),
            )
            return status, out, e.group(1) if changed else None
        m = re.fullmatch(r"/api/games/([^/]+)(/.*)?", path)
        if not m:
            return 404, {"detail": "Not Found"}, None
        game_id, rest = m.group(1), m.group(2) or ""
        since = _int(query.get("since"))

        def need_token() -> str:
            if not token:
                raise ValueError("X-Seat-Token header required")
            return token

        fn: Callable[[TableGame[Any]], Any]

        def truco(move: Callable[[GameSession], Any]) -> Callable[[TableGame[Any]], Any]:
            return lambda g: move(as_kind(g, GameSession))  # another game's table: 404

        if method == "GET" and rest == "":
            look = _int(query.get("look"))
            fn = lambda g: g.view(token, look, since)  # noqa: E731
        elif method == "POST" and rest == "/join":
            req = JoinRequest.model_validate(body)
            fn = lambda g: Joined(  # noqa: E731
                seat=req.seat, token=g.join(req.seat, req.name, req.character)
            )
        elif method == "POST" and rest == "/act":
            act = ActRequest.model_validate(body)
            action = to_action(act.action)
            t = need_token()
            fn = truco(lambda g: g.act(t, action, act.look, act.since))
        elif method == "POST" and rest == "/sena":
            s = SenaRequest.model_validate(body)
            t = need_token()
            fn = truco(
                lambda g: g.sena(t, s.sena, s.spot, s.duration_ms, s.target, s.look, s.since)
            )
        elif method == "GET" and rest == "/bot":
            t = need_token()
            fn = truco(lambda g: g.bot_state(t))
        elif method == "GET" and rest == "/record":
            t = need_token()
            fn = truco(lambda g: g.training_record(t))
        elif method == "POST" and rest == "/bot":
            move = BotMove.model_validate(body)
            t = need_token()
            fn = truco(lambda g: g.bot_act(t, move.action))
        elif method == "POST" and (r := re.fullmatch(r"/seats/(\d+)/reset", rest)):
            host = headers.get("x-host-token")
            if not host:
                raise ValueError("X-Host-Token header required")
            seat = int(r.group(1))
            fn = lambda g: g.reset_seat(host, seat)  # noqa: E731
        else:
            return 404, {"detail": "Not Found"}, None
        status, out, changed = self._run(game_id, fn)
        return status, out, game_id if changed else None

    def _create(self, body: LocalCreate) -> Answer:
        saved = {
            i: setup.SavedBot(b.name, b.character, b.settings, b.marker)
            for i, b in body.saved_bots.items()
        }
        try:
            seats = setup.seats(body, saved.get)
            config = setup.config(body)
            game = GameSession(
                PREFIX + secrets.token_urlsafe(6),
                config,
                seats,
                team_names=setup.team_names(body),
                speed=body.speed,
            )
        except GameError as e:
            return _error(422, str(e))
        self.games[game.id] = game
        tokens = {i: s.token for i, s in enumerate(game.seats) if s.client_bot and s.token}
        return 201, GameCreated(id=game.id, host_token=game.host_token, bot_tokens=tokens)

    def _create_escoba(self, body: EscobaCreate) -> Answer:
        try:
            config = EscobaConfig(body.format, body.target)
            seats = escoba_seats(body)
            game = EscobaSession(
                PREFIX + secrets.token_urlsafe(6),
                config,
                seats,
                speed=body.speed,
                assisted=body.assisted,
                party=body.party.setup() if body.party else None,
            )
        except (GameError, ValueError) as e:
            return _error(422, str(e))
        self.games[game.id] = game
        tokens = {i: s.token for i, s in enumerate(game.seats) if s.client_bot and s.token}
        return 201, GameCreated(id=game.id, host_token=game.host_token, bot_tokens=tokens)

    def _create_chancho(self, body: ChanchoCreate) -> Answer:
        try:
            game = ChanchoSession(
                PREFIX + secrets.token_urlsafe(6),
                chancho_config(body),
                chancho_seats(body),
                speed=body.speed,
                assisted=body.assisted,
            )
        except (GameError, ValueError) as e:
            return _error(422, str(e))
        self.games[game.id] = game
        return 201, GameCreated(id=game.id, host_token=game.host_token, bot_tokens={})

    def _create_chinchon(self, body: ChinchonCreate) -> Answer:
        try:
            config = chinchon_config(body)
            seats = chinchon_seats(body)
            game = ChinchonSession(
                PREFIX + secrets.token_urlsafe(6),
                config,
                seats,
                speed=body.speed,
                assisted=body.assisted,
                party=body.party.setup() if body.party else None,
            )
        except (GameError, ValueError) as e:
            return _error(422, str(e))
        self.games[game.id] = game
        tokens = {i: s.token for i, s in enumerate(game.seats) if s.client_bot and s.token}
        return 201, GameCreated(id=game.id, host_token=game.host_token, bot_tokens=tokens)

    def _run(self, game_id: str, fn: Callable[[TableGame[Any]], Any]) -> tuple[int, Any, bool]:
        """`registry.run` in memory: deal if due, call `fn`, drop the steps no view needs."""
        game = self.games.get(game_id)
        if game is None:
            return *_error(404, "Game not found"), False
        before = (game.version, game.next_step)
        game.tick(now_ms())
        try:
            out = fn(game)
            status = 200
        except NotFound as e:
            out, status = {"detail": str(e)}, 404
        except Forbidden as e:
            out, status = {"detail": str(e)}, 403
        except Conflict as e:
            out, status = {"detail": str(e)}, 409
        except GameError as e:
            out, status = {"detail": str(e)}, 400
        keep_from = game.previous_deal_step
        if keep_from is not None:
            game.steps = [s for s in game.steps if s.index >= keep_from - 1]
        return status, out, (game.version, game.next_step) != before

    # --- keeping a game across a reload ------------------------------------------------

    def dump(self, game_id: str) -> str:
        """The game and its steps, pickled, as base64."""
        game = self.games[game_id]
        return base64.b64encode(pickle.dumps((game, game.steps))).decode()

    def restore(self, game_id: str, data: str) -> bool:
        """Put back a game `dump` saved in this browser; False if it no longer loads (saved by
        an older version of the code)."""
        try:
            # This browser's own save (localStorage), read by this browser's worker only.
            game, steps = pickle.loads(base64.b64decode(data))  # noqa: S301
            if not isinstance(game, TableGame) or game.id != game_id:
                return False
            if not all(isinstance(s, Step) for s in steps):
                return False
        except Exception:
            return False
        game.steps = steps
        self.games[game_id] = game
        return True

    def forget(self, game_id: str) -> None:
        self.games.pop(game_id, None)
