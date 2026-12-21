"""Escoba de 15's own routes: creating a table and playing a card. Joining, the view and seat
resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends, HTTPException
from fastapi.openapi.models import Example

from app.escoba.game import Config
from app.games import registry
from app.games.escoba.schemas import EscobaCreate, EscobaPlay, EscobaView
from app.games.escoba.session import EscobaSession, seats
from app.games.platform import GameError, as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, run_game

router = APIRouter(prefix="/escoba", tags=["escoba"])

CREATE_EXAMPLES: dict[str, Example] = {
    "parejas": {
        "summary": "Two against two, you and a bot against two bots",
        "value": {
            "format": "parejas",
            "target": 30,
            "seats": [
                {"kind": "human", "name": "Ana"},
                {"kind": "bot", "level": "normal"},
                {"kind": "bot", "level": "dificil"},
                {"kind": "bot", "level": "normal"},
            ],
        },
    },
    "mano_a_mano": {
        "summary": "One against one, to 15",
        "value": {
            "format": "mano_a_mano",
            "target": 15,
            "seats": [{"kind": "human"}, {"kind": "bot", "level": "facil"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "take": {
        "summary": "A siete lifting a cinco and a tres",
        "value": {
            "card": {"number": 7, "suit": "oro"},
            "take": [{"number": 5, "suit": "copa"}, {"number": 3, "suit": "basto"}],
        },
    },
    "drop": {
        "summary": "A card that lifts nothing stays on the table",
        "value": {"card": {"number": 12, "suit": "espada"}, "take": []},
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
    """A new escoba de 15 partida: its `format` (`parejas` 2 v 2 with partners across,
    `mano_a_mano`, `tres` or `cuatro` alone), the `target` (15, 21 or 30) and one entry per
    seat (bots with a `level`: `facil`, `normal`, `dificil`). Human seats are taken with
    `POST /api/games/{game_id}/join`; the partida starts once all of them are."""
    try:
        config = Config(body.format, body.target)
        table = seats(body)
        game = registry.create(
            lambda game_id: EscobaSession(
                game_id,
                config,
                table,
                speed=body.speed,
                assisted=body.assisted,
                party=body.party.setup() if body.party else None,
            ),
            creator=creator,
        )
    except registry.Full as e:
        raise HTTPException(503, str(e)) from e
    except registry.TooMany as e:
        raise HTTPException(429, str(e)) from e
    except (GameError, ValueError) as e:
        raise HTTPException(422, str(e)) from e
    tokens = {i: s.token for i, s in enumerate(game.seats) if s.client_bot and s.token}
    return GameCreated(id=game.id, host_token=game.host_token, bot_tokens=tokens)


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
