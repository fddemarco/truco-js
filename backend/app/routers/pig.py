"""Pig's own routes: creating a table and moving (choosing the card to pass, putting the
hand on the table). Joining, the view and seat resets are every table game's
(`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.pig.schemas import PigCreate, PigPlay, PigView
from app.games.pig.session import PigSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/pig", tags=["pig"])

CREATE_EXAMPLES: dict[str, Example] = {
    "four": {
        "summary": "You against three bots",
        "value": {
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "easy"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "hard"},
            ],
        },
    },
    "elimination": {
        "summary": "Five players, eliminación",
        "value": {
            "elimination": True,
            "seats": [{"kind": "human"}, *[{"kind": "bot", "level": "normal"}] * 4],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "pass": {
        "summary": "Choose the card to pass to the left",
        "value": {"kind": "pass", "card": {"number": 3, "suit": "coin"}},
    },
    "pig": {
        "summary": "Put the hand on the table (four of a kind)",
        "value": {"kind": "pig"},
    },
    "follow": {
        "summary": "Put the hand down after someone else, 640 ms after seeing it",
        "value": {"kind": "pig", "reaction_ms": 640},
    },
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a pig game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[PigCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new pig match: 3 to 6 seats (bots with a `level`: `easy`, `normal`,
    `hard`) and `elimination` (who completes PIG is out and the rest play on). Human
    seats are taken with `POST /api/games/{game_id}/join`; the match starts once all of them
    are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Pass a card or put the hand down",
    responses={400: {"description": "Not a legal move now"}},
)
def play(
    game_id: str,
    body: Annotated[PigPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> PigView:
    """`pass`: the card you pass to the left; the pass happens once everyone chose (you can
    change it until then). `pig`: put your hand on the table, first with four of a kind
    (without them it is a hand en false: a letter), or after someone else; then send
    `reaction_ms`, how long you took since your table showed their hand. Another game's
    table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, PigSession).play(token, body), body.since)
