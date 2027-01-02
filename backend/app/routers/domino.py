"""Dominó's own routes: creating a table and moving (a tile, a draw). Joining, the view and
seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.domino.schemas import DominoCreate, DominoPlay, DominoView
from app.games.domino.session import DominoSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/domino", tags=["domino"])

CREATE_EXAMPLES: dict[str, Example] = {
    "heads_up": {
        "summary": "One against one, to 50",
        "value": {
            "format": "heads_up",
            "target": 50,
            "seats": [{"kind": "human"}, {"kind": "bot", "level": "easy"}],
        },
    },
    "pairs": {
        "summary": "Two against two, you and a bot against two bots",
        "value": {
            "format": "pairs",
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "hard"},
                {"kind": "bot", "level": "normal"},
            ],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "play": {
        "summary": "Put the 6-3 at the left end",
        "value": {"kind": "play", "tile": {"a": 3, "b": 6}, "side": "left"},
    },
    "draw": {"summary": "Draw a tile from the boneyard", "value": {"kind": "draw"}},
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a dominó game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[DominoCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new dominó match: its `format` (`heads_up`, `pairs` 2 v 2 with partners
    across, `three` or `four` alone), the `target` (50 or 100) and one entry per seat (bots
    with a `level`: `easy`, `normal`, `hard`). Human seats are taken with
    `POST /api/games/{game_id}/join`; the match starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Play a tile or draw one",
    responses={400: {"description": "Not your turn, or not a legal move"}},
)
def play(
    game_id: str,
    body: Annotated[DominoPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> DominoView:
    """Put a `tile` at one `side` of the line, or, when none of yours fits, draw one from the
    boneyard (`draw`). The view's `moves` are the legal ones. Whoever can do neither passes by
    itself. Answers with the table after the move and the bots after it. Another game's table
    is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, DominoSession).play(token, body), body.since)
