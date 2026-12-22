"""Poker's own routes: creating a table and moving. Joining, the view and seat resets are every
table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.platform import as_kind
from app.games.poker.schemas import PokerCreate, PokerPlay, PokerView
from app.games.poker.session import PokerSession
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/poker", tags=["poker"])

CREATE_EXAMPLES: dict[str, Example] = {
    "bot": {
        "summary": "Against a bot",
        "value": {"seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "normal"}]},
    },
    "people": {
        "summary": "Two people and a bot, with more chips and blinds that go up fast",
        "value": {
            "stack": 2000,
            "pace": 4,
            "seats": [{"kind": "human"}, {"kind": "human"}, {"kind": "bot", "level": "dificil"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "igualar": {"summary": "Call", "value": {"kind": "igualar"}},
    "pasar": {"summary": "Check", "value": {"kind": "pasar"}},
    "apostar": {
        "summary": "Bet or raise to 120 chips in front",
        "value": {"kind": "apostar", "to": 120},
    },
    "irse": {"summary": "Fold", "value": {"kind": "irse"}},
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a Texas hold'em game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[PokerCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new partida of no-limit Texas hold'em, a tournament with play chips: 2 to 6 seats
    (bots with a `level`: `facil`, `normal`, `dificil`), the `stack` everyone starts with and
    the hands between levels of blinds (`pace`). Human seats are taken with
    `POST /api/games/{game_id}/join`; the partida starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Fold, check, call, bet or raise",
    responses={400: {"description": "Not a legal move now"}},
)
def play(
    game_id: str,
    body: Annotated[PokerPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> PokerView:
    """`irse` folds, `pasar` checks, `igualar` calls and `apostar` bets or raises to `to` chips
    in front of the seat, between the view's `options.min_to` and `options.max_to` (all-in) in
    chips of 5. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, PokerSession).play(token, body), body.since)
