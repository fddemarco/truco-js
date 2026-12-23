"""Damas' own routes: creating a table and moving (a piece, or blowing one off). Joining, the view
and seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.damas.schemas import DamasCreate, DamasPlay, DamasView
from app.games.damas.session import DamasSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/damas", tags=["damas"])

CREATE_EXAMPLES: dict[str, Example] = {
    "bot": {
        "summary": "Against a bot",
        "value": {"seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "normal"}]},
    },
    "people": {
        "summary": "Two people, with soplar",
        "value": {"comer": "soplar", "seats": [{"kind": "human"}, {"kind": "human"}]},
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "jugar": {"summary": "From c3 to d4", "value": {"kind": "jugar", "path": [42, 35]}},
    "comer": {
        "summary": "From c3, taking two: over d4 to e5 and over f6 to g7",
        "value": {"kind": "jugar", "path": [42, 28, 14]},
    },
    "soplar": {
        "summary": "Blow off the piece at d4, which didn't take",
        "value": {"kind": "soplar", "cell": 35},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a damas game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[DamasCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new partida: two seats (bots with a `level`: `facil`, `normal`, `dificil`) and `comer`,
    what happens to who doesn't take when they could (`obligatorio`: it isn't allowed; `soplar`:
    the rival may blow the piece off). Human seats are taken with
    `POST /api/games/{game_id}/join`; the partida starts once all of them are, and who has the
    white pieces is drawn."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Move a piece, or blow one off",
    responses={400: {"description": "Not a legal move now"}},
)
def play(
    game_id: str,
    body: Annotated[DamasPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> DamasView:
    """`jugar`: a piece goes along `path`, where it is and every cell it lands on: one of the
    view's `moves`. `soplar`: take off the rival's piece at `cell`, one of the view's
    `soplables`; it is still your turn to move. A cell is a number, row by row, as the white
    player sees the board: 0 is a8, 42 is c3, 63 is h1. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, DamasSession).play(token, body), body.since)
