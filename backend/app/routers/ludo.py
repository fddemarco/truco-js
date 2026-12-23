"""Ludo's own routes: creating a table and moving (rolling the die, moving a token). Joining,
the view and seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.ludo.schemas import LudoCreate, LudoPlay, LudoView
from app.games.ludo.session import LudoSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/ludo", tags=["ludo"])

CREATE_EXAMPLES: dict[str, Example] = {
    "bot": {
        "summary": "Against a bot",
        "value": {"seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "normal"}]},
    },
    "short": {
        "summary": "Three people, two tokens each and no barriers",
        "value": {
            "fichas": 2,
            "barreras": False,
            "seats": [{"kind": "human"}, {"kind": "human"}, {"kind": "human"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "tirar": {"summary": "Roll the die", "value": {"kind": "tirar"}},
    "mover": {
        "summary": "Move the second token what the die says",
        "value": {"kind": "mover", "token": 1},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a ludo game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[LudoCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new partida: 2 to 4 seats (bots with a `level`: `facil`, `normal`, `dificil`), `fichas`
    (4 or 2 each), `barreras` (two tokens together stop the rivals) and `premio` (another roll
    for eating or getting home). Human seats are taken with `POST /api/games/{game_id}/join`;
    the partida starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Roll the die or move a token",
    responses={400: {"description": "Not a legal move now"}},
)
def play(
    game_id: str,
    body: Annotated[LudoPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> LudoView:
    """`tirar`: roll; the server decides the number. If it leaves one move, or none, the table
    makes it or passes. `mover`: move `token`, one of the view's `moves`. Another game's table
    is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, LudoSession).play(token, body), body.since)
