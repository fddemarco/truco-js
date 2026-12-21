"""Chancho va's own routes: creating a table and moving (choosing the card to pass, putting the
hand on the table). Joining, the view and seat resets are every table game's
(`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends, HTTPException
from fastapi.openapi.models import Example

from app.games import registry
from app.games.chancho.schemas import ChanchoCreate, ChanchoPlay, ChanchoView
from app.games.chancho.session import ChanchoSession, config, seats
from app.games.platform import GameError, as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, run_game

router = APIRouter(prefix="/chancho", tags=["chancho"])

CREATE_EXAMPLES: dict[str, Example] = {
    "four": {
        "summary": "You against three bots",
        "value": {
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "facil"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "dificil"},
            ],
        },
    },
    "eliminacion": {
        "summary": "Five players, eliminación",
        "value": {
            "eliminacion": True,
            "seats": [{"kind": "human"}, *[{"kind": "bot", "level": "normal"}] * 4],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "pasar": {
        "summary": "Choose the card to pass to the left",
        "value": {"kind": "pasar", "card": {"number": 3, "suit": "oro"}},
    },
    "chancho": {
        "summary": "Put the hand on the table (four of a kind)",
        "value": {"kind": "chancho"},
    },
    "follow": {
        "summary": "Put the hand down after someone else, 640 ms after seeing it",
        "value": {"kind": "chancho", "reaction_ms": 640},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a chancho va game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[ChanchoCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new chancho va partida: 3 to 6 seats (bots with a `level`: `facil`, `normal`,
    `dificil`) and `eliminacion` (who completes CHANCHO is out and the rest play on). Human
    seats are taken with `POST /api/games/{game_id}/join`; the partida starts once all of them
    are."""
    try:
        cfg = config(body)
        table = seats(body)
        game = registry.create(
            lambda game_id: ChanchoSession(
                game_id, cfg, table, speed=body.speed, assisted=body.assisted
            ),
            creator=creator,
        )
    except registry.Full as e:
        raise HTTPException(503, str(e)) from e
    except registry.TooMany as e:
        raise HTTPException(429, str(e)) from e
    except (GameError, ValueError) as e:
        raise HTTPException(422, str(e)) from e
    return GameCreated(id=game.id, host_token=game.host_token, bot_tokens={})


@router.post(
    "/{game_id}/play",
    summary="Pass a card or put the hand down",
    responses={400: {"description": "Not a legal move now"}},
)
def play(
    game_id: str,
    body: Annotated[ChanchoPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> ChanchoView:
    """`pasar`: the card you pass to the left; the pass happens once everyone chose (you can
    change it until then). `chancho`: put your hand on the table, first with four of a kind
    (without them it is a mano en falso: a letter), or after someone else; then send
    `reaction_ms`, how long you took since your table showed their hand. Another game's
    table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, ChanchoSession).play(token, body), body.since)
