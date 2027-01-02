"""Escoba de 15's own routes: creating a table and playing a card. Joining, the view and seat
resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.escoba.schemas import EscobaCreate, EscobaPlay, EscobaView
from app.games.escoba.session import EscobaSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/escoba", tags=["escoba"])

CREATE_EXAMPLES: dict[str, Example] = {
    "pairs": {
        "summary": "Two against two, you and a bot against two bots",
        "value": {
            "format": "pairs",
            "target": 30,
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "hard"},
                {"kind": "bot", "level": "normal"},
            ],
        },
    },
    "heads_up": {
        "summary": "One against one, to 15",
        "value": {
            "format": "heads_up",
            "target": 15,
            "seats": [{"kind": "human"}, {"kind": "bot", "level": "easy"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "take": {
        "summary": "A seven lifting a cinco and a three",
        "value": {
            "card": {"number": 7, "suit": "coin"},
            "take": [{"number": 5, "suit": "cup"}, {"number": 3, "suit": "club"}],
        },
    },
    "drop": {
        "summary": "A card that lifts nothing stays on the table",
        "value": {"card": {"number": 12, "suit": "sword"}, "take": []},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create an escoba game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[EscobaCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new escoba de 15 match: its `format` (`pairs` 2 v 2 with partners across,
    `heads_up`, `three` or `four` alone), the `target` (15, 21 or 30) and one entry per
    seat (bots with a `level`: `easy`, `normal`, `hard`). Human seats are taken with
    `POST /api/games/{game_id}/join`; the match starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Play a card",
    responses={400: {"description": "Not your turn, or not a legal move"}},
)
def play(
    game_id: str,
    body: Annotated[EscobaPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> EscobaView:
    """Play `card` from your hand, lifting the table cards in `take` that make 15 with it
    (an empty `take`: the card stays on the table, only when it can lift nothing). The view's
    `moves` are the legal ones. Answers with the table after the move and the bots after it.
    Another game's table is 404 here."""
    return run_game(
        game_id,
        lambda g: as_kind(g, EscobaSession).play(token, body.card, body.take, body.since),
        body.since,
    )
