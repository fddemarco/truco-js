"""Backgammon's own routes: creating a table and moving (rolling, a turn's moves, the cube).
Joining, the view and seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.backgammon.schemas import BackgammonCreate, BackgammonPlay, BackgammonView
from app.games.backgammon.session import BackgammonSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/backgammon", tags=["backgammon"])

CREATE_EXAMPLES: dict[str, Example] = {
    "bot": {
        "summary": "Against a bot",
        "value": {"seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "normal"}]},
    },
    "people": {
        "summary": "Two people, to five points with the doubling cube",
        "value": {
            "target": 5,
            "cubo": True,
            "seats": [{"kind": "human"}, {"kind": "human"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "tirar": {"summary": "Roll the dice", "value": {"kind": "tirar"}},
    "mover": {
        "summary": "Play a 3 and a 1: from 8 to 5 and from 6 to 5",
        "value": {"kind": "mover", "moves": [{"start": 8, "die": 3}, {"start": 6, "die": 1}]},
    },
    "doblar": {"summary": "Offer to play for double", "value": {"kind": "doblar"}},
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a backgammon game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[BackgammonCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new partido: two seats (bots with a `level`: `facil`, `normal`, `dificil`), the `target`
    (1, 3, 5 or 7 points) and `cubo`, whether it is played with the doubling cube. Human seats
    are taken with `POST /api/games/{game_id}/join`; it starts once all of them are."""
    return create_game(body, creator)  # type: ignore[arg-type]


@router.post(
    "/{game_id}/play",
    summary="Roll, move or turn the cube",
    responses={400: {"description": "Not a legal move now"}},
)
def play(
    game_id: str,
    body: Annotated[BackgammonPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> BackgammonView:
    """`tirar`: roll the two dice. `mover`: the whole turn in `moves`, in order, each the point a
    checker leaves (25: the bar) and the die it uses. Both dice have to be used if they can. With
    the cube, `doblar` before rolling, and the rival answers with `aceptar` or `rechazar`. The
    table passes for whoever can't move. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, BackgammonSession).play(token, body), body.since)
