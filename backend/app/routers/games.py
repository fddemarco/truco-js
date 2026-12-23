import hashlib
from collections.abc import Callable
from typing import Annotated, Any

from fastapi import APIRouter, Body, Depends, Header, HTTPException, Path, Response

from app.games import create, registry, setup
from app.games.canasta.schemas import CanastaView
from app.games.casita.schemas import CasitaView
from app.games.chancho.schemas import ChanchoView
from app.games.chinchon.schemas import ChinchonView
from app.games.domino.schemas import DominoView
from app.games.escoba.schemas import EscobaView
from app.games.examples import ACT_EXAMPLES, CREATE_EXAMPLES, JOIN_EXAMPLES, SENA_EXAMPLES
from app.games.generala.schemas import GeneralaView
from app.games.naval.schemas import NavalView
from app.games.palabras.schemas import PalabrasView
from app.games.platform import Conflict, Forbidden, GameError, NotFound, TableGame, as_kind
from app.games.poker.schemas import PokerView
from app.games.room_schemas import RoomView
from app.games.schemas import (
    ActRequest,
    BotMove,
    BotState,
    GameCreate,
    GameCreated,
    GameView,
    Joined,
    JoinRequest,
    ModifierInfo,
    ScoringInfo,
    SenaRequest,
    TrainingRecord,
)
from app.games.session import GameSession
from app.games.views import to_action
from app.ratelimit import client_key, rate_limited

router = APIRouter(prefix="/games", tags=["games"])

# Tokens travel in headers, never in URLs, so access logs and proxies don't record them.
SeatToken = Annotated[str, Header(alias="X-Seat-Token")]
HostToken = Annotated[str, Header(alias="X-Host-Token")]
SEAT = Path(ge=0, le=5)
# The view of any game: its `game` says which.
AnyView = (
    GameView
    | EscobaView
    | ChinchonView
    | ChanchoView
    | CasitaView
    | CanastaView
    | DominoView
    | PalabrasView
    | GeneralaView
    | NavalView
    | PokerView
)


def run_game[T](
    game_id: str,
    fn: Callable[[TableGame[Any]], T],
    since: int | None = None,
    seen: registry.Seen | None = None,
) -> T:
    """Call into the game (loaded and saved by the registry), mapping its errors to HTTP
    status codes. Seats, views and seat resets work on any game."""
    try:
        return registry.run(game_id, fn, since, seen)
    except NotFound as e:
        raise HTTPException(404, str(e)) from e
    except Forbidden as e:
        raise HTTPException(403, str(e)) from e
    except Conflict as e:
        raise HTTPException(409, str(e)) from e
    except GameError as e:
        raise HTTPException(400, str(e)) from e


def make_game[G: TableGame[Any]](make: Callable[[str], G], creator: str) -> G:
    """Store a new game (or room), mapping why it can't be made to HTTP status codes."""
    try:
        return registry.create(make, creator=creator)
    except registry.Full as e:
        raise HTTPException(503, str(e)) from e
    except registry.TooMany as e:
        raise HTTPException(429, str(e)) from e
    except (GameError, ValueError) as e:
        raise HTTPException(422, str(e)) from e


def create_game(body: create.Create, creator: str) -> GameCreated:
    return create.created(make_game(lambda game_id: create.table(game_id, body), creator))


def _truco[T](game_id: str, fn: Callable[[GameSession], T], since: int | None = None) -> T:
    """`run_game` for truco's own moves: another game's table is 404 here."""
    return run_game(game_id, lambda game: fn(as_kind(game, GameSession)), since)


@router.get("/scoring", summary="Canto points (defaults)")
def scoring_info() -> ScoringInfo:
    """The canto chains a game can give points to, with the reglamento's points (the
    defaults). Send changed ones as `scoring` when creating a game."""
    return setup.scoring_info()


@router.get("/party/modifiers", summary="Modo Fiesta modifiers")
def party_modifiers() -> list[ModifierInfo]:
    """The Modo Fiesta catalogue: every modifier a run can draw, with its scope (jugador,
    equipo, mesa), kind (instantaneo, carga, etapa, permanente), grant and power (1-5). Send
    `party` when creating a game to play one; `party.modifiers` limits the draw to some ids."""
    return setup.party_catalogue()


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[GameCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new game with its rule `mode`, `format` and one entry per seat: 2 seats for
    `pica_pica`, 4 for `parejas` and `parejas_pica_pica`, 6 otherwise. Bot seats play
    themselves; each human seat is taken with `POST /{game_id}/join`, and the game starts once
    all of them are. Keep the `host_token`: it frees a seat whose player lost their token."""
    return create_game(body, creator)


@router.post("/{game_id}/join", summary="Take a seat")
def join_game(
    game_id: str, body: Annotated[JoinRequest, Body(openapi_examples=JOIN_EXAMPLES)]
) -> Joined:
    """Take a free human seat. The answer's `token` is the seat's: send it as
    `X-Seat-Token` to see its cards and to move. 409 if the seat is taken or not a human
    one."""
    token = run_game(game_id, lambda game: game.join(body.seat, body.name, body.character))
    return Joined(seat=body.seat, token=token)


# Without this the browser keeps the view and adds If-None-Match itself to the app's plain
# polls: the server answers 304 to those too, and an idle player's seat is never marked as seen.
NO_STORE = {"Cache-Control": "no-store"}


def _etag(view_rev: int, token: str | None, look: int | None, since: int | None) -> str:
    """The view's tag: the table's `view_rev` and the request's own view of it (the seat,
    the camera, the steps the client has)."""
    asked = hashlib.sha256(f"{token or ''}|{look}|{since}".encode()).hexdigest()[:16]
    return f'W/"{view_rev}-{asked}"'


@router.get(
    "/{game_id}",
    summary="The table (poll this)",
    responses={304: {"description": "Nothing changed since the view `If-None-Match` names"}},
)
def game_view(
    game_id: str,
    response: Response,
    look: int | None = None,
    since: int | None = None,
    x_seat_token: Annotated[str | None, Header(alias="X-Seat-Token")] = None,
    x_other_seats: Annotated[str | None, Header(alias="X-Other-Seats")] = None,
    if_none_match: Annotated[str | None, Header(alias="If-None-Match")] = None,
) -> AnyView | RoomView:
    """The table as the seat of `X-Seat-Token` sees it (none: a spectator), for any game:
    `game` says which (truco's `GameView`, escoba's `EscobaView`, chinchón's
    and conga's `ChinchonView`, chancho va's `ChanchoView`, casita robada's `CasitaView`,
    canasta's `CanastaView`, dominó's `DominoView`, the word game's `PalabrasView`,
    generala's `GeneralaView`, batalla naval's `NavalView`, poker's `PokerView`). With a token,
    `my_cards` are the seat's cards and `actions` its legal moves right now, ready to send to
    `POST /{game_id}/act`. Before an online game starts, its room (`RoomView`, `room: true`).
    Clients poll this about every 2 s; the table deals the next
    mano on the first request after `deal_at`.

    `look`: the seat the viewer's camera is on; only its señas are visible (14.4).
    `since`: the last step the client has; the view carries the steps after it.

    Conditional: the answer's `ETag`, sent back as `If-None-Match` with the same token, `look`
    and `since`, gets an empty 304 while nothing at the table changed and nothing is due,
    without loading the game. A 304 doesn't mark the seat as seen: poll without it every few
    seconds (the app does every 6 s), or the seat shows as away after 20 s.

    A player away while others wait has 30 s to come back (their seat's `forfeit_at`), then
    the game ends (`ended`). A device playing several seats sends the other seats' tokens in
    `X-Other-Seats`, separated by commas, so they all count as here."""
    response.headers.update(NO_STORE)
    if if_none_match is not None:
        view_rev = registry.peek(game_id)
        if view_rev is not None:
            tag = _etag(view_rev, x_seat_token, look, since)
            if if_none_match == tag:
                return Response(status_code=304, headers={"ETag": tag, **NO_STORE})  # type: ignore[return-value]
    seen = registry.Seen()
    others = [t for t in (x_other_seats or "").split(",") if t][:5]
    view = run_game(game_id, lambda game: game.view(x_seat_token, look, since, others), since, seen)
    if seen.view_rev > 0:
        response.headers["ETag"] = _etag(seen.view_rev, x_seat_token, look, since)
    return view


@router.post(
    "/{game_id}/act",
    summary="Move: canto, answer, card, seña...",
    responses={400: {"description": "Not a legal move for this seat now"}},
)
def act(
    game_id: str,
    body: Annotated[ActRequest, Body(openapi_examples=ACT_EXAMPLES)],
    token: SeatToken,
) -> GameView:
    """Every move goes here: cantos (`envido`, `real_envido`, `falta_envido`, `truco`,
    `retruco`, `vale_cuatro`), their answers (`quiero`, `no_quiero`), playing a card
    (`jugar` + `card`), leaving (`me_voy_al_mazo`, `nos_vamos_al_mazo`), strict señas
    (`sena` + `sena`) and the interactive-mode moves (`declarar` + `number`, `son_buenas`,
    `reclamar`, `objetar`, `pedir_perdon`, `aceptar_perdon`, `tapar` + `card`, `mostrar` +
    `card`). The legal ones are the view's `actions`: send one as it is. Answers with the
    table after the move, and after the bots that play next."""
    action = to_action(body.action)
    return _truco(game_id, lambda game: game.act(token, action, body.look, body.since), body.since)


@router.post(
    "/{game_id}/sena",
    summary="Make a seña (interactive mode)",
    responses={400: {"description": "Strict mode, no partners, or no mano in progress"}},
)
def sena(
    game_id: str,
    body: Annotated[SenaRequest, Body(openapi_examples=SENA_EXAMPLES)],
    token: SeatToken,
) -> GameView:
    """A timed seña at the table (Anexo C), in interactive games with partners (every
    format but `pica_pica`): the gesture (`sena_01`...`sena_12`), where on the face it is
    made (`spot`), for how long, and optionally the partner it is meant for. Every seat whose
    camera is on you sees it live in `senas`. A seña from outside the current duelo is
    interference (15.6). Strict games make señas with `POST /{game_id}/act` instead
    (`{"kind": "sena", "sena": "sena_01"}`)."""
    return _truco(
        game_id,
        lambda game: game.sena(
            token, body.sena, body.spot, body.duration_ms, body.target, body.look, body.since
        ),
        body.since,
    )


@router.get("/{game_id}/bot", summary="Client-side bot: its seat's state")
def bot_state(game_id: str, token: SeatToken) -> BotState:
    """A client-side bot's seat: the mano so far in the sim's codes, for the host's browser
    that plays it (`frontend/src/lib/bots/`)."""
    return _truco(game_id, lambda game: game.bot_state(token))


@router.get("/{game_id}/sim", summary="A seat's state in the sim's codes")
def seat_state(game_id: str, token: SeatToken) -> BotState:
    """What the caller's own seat knows of the mano, in the same shape and codes as
    `GET /{game_id}/bot`, for any seat. Assisted mode asks the champion bot what it
    would play from it."""
    return _truco(game_id, lambda game: game.seat_state(token))


@router.get("/{game_id}/record", summary="A finished partido in the sim's codes")
def training_record(game_id: str, token: SeatToken) -> TrainingRecord:
    """The whole partido, mano by mano (dealer, both hands, every move as [seat, code]), for a
    seated player once it is over: strict pica-pica with the default canto points only (403
    otherwise, 400 while it runs). Send it to `POST /api/training/wins` after a win."""
    return _truco(game_id, lambda game: game.training_record(token))


@router.post("/{game_id}/bot", summary="Client-side bot: move")
def bot_act(game_id: str, body: BotMove, token: SeatToken) -> BotState:
    """A client-side bot's move, as a sim code; null when the browser's bot can't tell what to
    play, and the server's bot plays this move for it. `then`: the tokens of the host's other
    client-side bots; when the turn passes to one of them, `next` has its state."""
    return _truco(game_id, lambda game: game.bot_act(token, body.action, body.then))


@router.post("/{game_id}/seats/{seat}/reset", summary="Free a seat (host only)")
def reset_seat(game_id: str, host_token: HostToken, seat: Annotated[int, SEAT]) -> AnyView:
    """The host frees a human seat whose player lost their token; it can be joined again."""
    return run_game(game_id, lambda game: game.reset_seat(host_token, seat))


@router.post(
    "/{game_id}/forfeit",
    summary="Give the game up",
    responses={400: {"description": "Not started, over already, or this player is out of it"}},
)
def forfeit(game_id: str, token: SeatToken) -> AnyView:
    """The seat's player gives up: the game ends for everyone, and their side loses. The
    view's `ended` says who and which seats win (none when several sides were still playing)."""
    return run_game(game_id, lambda game: game.forfeit(token))


@router.post("/{game_id}/leave", status_code=204, summary="Say this player left the table")
def leave(game_id: str, token: SeatToken) -> None:
    """The app sends it when a player closes the table, so the others see it at once instead
    of 20 s later. The game ends 30 s after unless the player is seen again (any view or move
    with the token)."""
    run_game(game_id, lambda game: game.leave(token))


@router.post(
    "/{game_id}/end",
    summary="End the game (host only)",
    responses={400: {"description": "Not started, or over already"}},
)
def end_game(game_id: str, host_token: HostToken) -> AnyView:
    """The host ends a running game for everyone, with no winner."""
    return run_game(game_id, lambda game: game.end(host_token))
