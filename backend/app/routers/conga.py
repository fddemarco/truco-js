"""Conga's own routes: creating a table and a move (draw, throw or cut). Joining, the view and
seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.chinchon.schemas import ChinchonPlay, ChinchonView
from app.games.conga.schemas import CongaCreate
from app.games.conga.session import CongaSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.chinchon import PLAY_EXAMPLES
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/conga", tags=["conga"])

CREATE_EXAMPLES: dict[str, Example] = {
    "three": {
        "summary": "You against two bots, 40 cards, to 100, with reenganche",
        "value": {
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "dificil"},
            ],
        },
    },
    "two": {
        "summary": "One against one, 50 cards, to 70",
        "value": {"seats": [{"kind": "human"}, {"kind": "human"}], "deck": 50, "limit": 70},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a conga game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[CongaCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new conga partida for 2 to 4 players, one entry per seat (bots with a `level`:
    `facil`, `normal`, `dificil`), with its options: the `deck` (40 or 48 cards with the as de
    oros as comodín, or 50 with two), the `limit` (70, 100 or 150) and `reenganche`. Human
    seats are taken with `POST /api/games/{game_id}/join`; the partida starts once all of them
    are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Draw, throw or cut",
    responses={400: {"description": "Not your turn, or not a legal move"}},
)
def play(
    game_id: str,
    body: Annotated[ChinchonPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> ChinchonView:
    """On your turn, `robar` from the `mazo` or the `pozo`, then `tirar` a card to the pozo or
    `cortar` putting a card face down, as at chinchón. The mano opens the hand with eight cards
    and only throws; `cut_blocked` says why a hand that adds up to 5 or less may not cut. The
    view's `moves` are the legal ones. Answers with the table after the move and the bots after
    it. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, CongaSession).play(token, body), body.since)
