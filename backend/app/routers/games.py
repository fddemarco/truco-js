from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Body, Depends, Header, HTTPException, Path
from sqlmodel import Session

from app.bots.settings import PRESETS, BotSettings
from app.db import get_session
from app.games import registry
from app.games.characters import CHARACTER_NAMES, Character, Marker, assign_characters
from app.games.examples import ACT_EXAMPLES, CREATE_EXAMPLES, JOIN_EXAMPLES, SENA_EXAMPLES
from app.games.schemas import (
    ActRequest,
    BotMove,
    BotState,
    ChainInfo,
    GameCreate,
    GameCreated,
    GameView,
    Joined,
    JoinRequest,
    ScoringInfo,
    ScoringSetup,
    SeatSetup,
    SenaRequest,
)
from app.games.session import Conflict, Forbidden, GameError, GameSession, NotFound, Seat
from app.games.views import to_action
from app.models import BotConfig
from app.ratelimit import rate_limited
from app.truco.config import GameConfig
from app.truco.envido import EnvidoCall
from app.truco.scoring import (
    REGLAMENTO,
    ChainPoints,
    Scoring,
    ScoringError,
    envido_chains,
    truco_chains,
)
from app.truco.truco import TrucoCall

router = APIRouter(prefix="/games", tags=["games"])

# Tokens travel in headers, never in URLs, so access logs and proxies don't record them.
SeatToken = Annotated[str, Header(alias="X-Seat-Token")]
HostToken = Annotated[str, Header(alias="X-Host-Token")]
SEAT = Path(ge=0, le=5)


def _bot(
    setup: SeatSetup, session: Session
) -> tuple[str | None, Character | None, BotSettings, Marker | None]:
    """A saved bot keeps its name, character and marker; a preset plays as its seat's
    character."""
    if setup.bot_id is not None:
        saved = session.get(BotConfig, setup.bot_id)
        if saved is None:
            raise HTTPException(422, f"Saved bot {setup.bot_id} not found")
        character = Character(saved.character) if saved.character else None
        marker = Marker(saved.marker) if saved.marker else None
        return saved.name, character, BotSettings.model_validate(saved.settings), marker
    preset = next((p for p in PRESETS if p.key == (setup.bot_preset or PRESETS[0].key)), None)
    if preset is None:
        raise HTTPException(422, f"Unknown bot preset {setup.bot_preset!r}")
    return None, None, preset.settings, None


def _run[T](game_id: str, fn: Callable[[GameSession], T], since: int | None = None) -> T:
    """Call into the game (loaded and saved by the registry), mapping its errors to HTTP
    status codes."""
    try:
        return registry.run(game_id, fn, since)
    except NotFound as e:
        raise HTTPException(404, str(e)) from e
    except Forbidden as e:
        raise HTTPException(403, str(e)) from e
    except Conflict as e:
        raise HTTPException(409, str(e)) from e
    except GameError as e:
        raise HTTPException(400, str(e)) from e


def _scoring(setup: ScoringSetup | None) -> Scoring:
    if setup is None:
        return REGLAMENTO
    try:
        return Scoring.build(
            setup.target,
            [(c.chain, ChainPoints(c.quiero, c.no_quiero)) for c in setup.chains],
        )
    except ScoringError as e:
        raise HTTPException(422, str(e)) from e


@router.get("/scoring", summary="Canto points (defaults)")
def scoring_info() -> ScoringInfo:
    """The canto chains a game can give points to, with the reglamento's points (the
    defaults). Send changed ones as `scoring` when creating a game."""
    chains = []
    for chain in envido_chains():
        calls = [EnvidoCall(c) for c in chain]
        falta = calls[-1] == EnvidoCall.FALTA_ENVIDO
        quiero = (
            None
            if falta
            else REGLAMENTO.envido_points(calls, True, pica_pica=False, scores=(0, 0), winner=0)
        )
        no_quiero = REGLAMENTO.envido_points(calls, False, pica_pica=False, scores=(0, 0), winner=0)
        chains.append(
            ChainInfo(family="envido", chain=list(chain), quiero=quiero, no_quiero=no_quiero)
        )
    for chain in truco_chains():
        calls = [TrucoCall(c) for c in chain]
        chains.append(
            ChainInfo(
                family="truco",
                chain=list(chain),
                quiero=REGLAMENTO.truco_quiero(calls),
                no_quiero=REGLAMENTO.truco_no_quiero(calls, calls[:-1]),
            )
        )
    return ScoringInfo(
        target=REGLAMENTO.target,
        chains=chains,
    )


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a game",
    responses={503: {"description": "Too many games running"}},
)
def new_game(
    body: Annotated[GameCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    session: Session = Depends(get_session),
) -> GameCreated:
    """A new game with its rule `mode`, `format` and one entry per seat: 2 seats for
    `pica_pica`, 4 for `parejas`, 6 otherwise. Bot seats play themselves; each human seat is
    taken with `POST /{game_id}/join`, and the game starts once all of them are. Keep the
    `host_token`: it frees a seat whose player lost their token."""
    bots = {i: _bot(s, session) for i, s in enumerate(body.seats) if s.kind == "bot"}
    for s in body.seats:
        if s.kind == "client_bot" and not s.client_bot:
            raise HTTPException(422, "a client_bot seat needs its client_bot name")
    wanted = [s.character or (bots[i][1] if i in bots else None) for i, s in enumerate(body.seats)]
    characters = assign_characters(wanted)
    seats = []
    for i, setup in enumerate(body.seats):
        character = characters[i]
        if i in bots:
            saved_name, _, settings, saved_marker = bots[i]
            name = setup.name.strip() or saved_name or CHARACTER_NAMES[character]
            marker = setup.marker or saved_marker
            seats.append(Seat("bot", name, character, settings, marker=marker))
        elif setup.kind == "client_bot":
            name = setup.name.strip() or CHARACTER_NAMES[character]
            seats.append(
                Seat("bot", name, character, client_bot=setup.client_bot, marker=setup.marker)
            )
        else:
            name = setup.name.strip() or f"Jugador {i + 1}"
            seats.append(Seat("human", name, character))
    names = (body.team_names[0], body.team_names[1]) if body.team_names else None
    try:
        config = GameConfig(mode=body.mode, format=body.format, scoring=_scoring(body.scoring))
        game = registry.create_game(config, seats, names, speed=body.speed)
    except registry.Full as e:
        raise HTTPException(503, str(e)) from e
    except GameError as e:
        raise HTTPException(422, str(e)) from e
    tokens = {i: s.token for i, s in enumerate(game.seats) if s.client_bot and s.token}
    return GameCreated(id=game.id, host_token=game.host_token, bot_tokens=tokens)


@router.post("/{game_id}/join", summary="Take a seat")
def join_game(
    game_id: str, body: Annotated[JoinRequest, Body(openapi_examples=JOIN_EXAMPLES)]
) -> Joined:
    """Take a free human seat. The answer's `token` is the seat's: send it as
    `X-Seat-Token` to see its cards and to move. 409 if the seat is taken or not a human
    one."""
    token = _run(game_id, lambda game: game.join(body.seat, body.name, body.character))
    return Joined(seat=body.seat, token=token)


@router.get("/{game_id}", summary="The table (poll this)")
def game_view(
    game_id: str,
    look: int | None = None,
    since: int | None = None,
    x_seat_token: Annotated[str | None, Header(alias="X-Seat-Token")] = None,
) -> GameView:
    """The table as the seat of `X-Seat-Token` sees it (none: a spectator). With a token,
    `my_cards` are the seat's cards and `actions` its legal moves right now, ready to send to
    `POST /{game_id}/act`. Clients poll this about once a second; the table deals the next
    mano on the first request after `deal_at`.

    `look`: the seat the viewer's camera is on; only its señas are visible (14.4).
    `since`: the last step the client has; the view carries the steps after it."""
    return _run(game_id, lambda game: game.view(x_seat_token, look, since), since)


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
    return _run(game_id, lambda game: game.act(token, action, body.look, body.since), body.since)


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
    """A timed seña at the table (Anexo C), in interactive games with partners (`parejas`,
    `redonda`, `reglamento`): the gesture (`sena_01`...`sena_12`), where on the face it is
    made (`spot`), for how long, and optionally the partner it is meant for. Every seat whose
    camera is on you sees it live in `senas`. A seña from outside the current duelo is
    interference (15.6). Strict games make señas with `POST /{game_id}/act` instead
    (`{"kind": "sena", "sena": "sena_01"}`)."""
    return _run(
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
    return _run(game_id, lambda game: game.bot_state(token))


@router.get("/{game_id}/sim", summary="A seat's state in the sim's codes")
def seat_state(game_id: str, token: SeatToken) -> BotState:
    """What the caller's own seat knows of the mano, in the same shape and codes as
    `GET /{game_id}/bot`, for any seat of a strict pica-pica, parejas or redonda game (403
    otherwise). Assisted mode asks the champion bot what it would play from it."""
    return _run(game_id, lambda game: game.seat_state(token))


@router.post("/{game_id}/bot", summary="Client-side bot: move")
def bot_act(game_id: str, body: BotMove, token: SeatToken) -> BotState:
    """A client-side bot's move, as a sim code."""
    return _run(game_id, lambda game: game.bot_act(token, body.action))


@router.post("/{game_id}/seats/{seat}/reset", summary="Free a seat (host only)")
def reset_seat(game_id: str, host_token: HostToken, seat: Annotated[int, SEAT]) -> GameView:
    """The host frees a human seat whose player lost their token; it can be joined again."""
    return _run(game_id, lambda game: game.reset_seat(host_token, seat))
