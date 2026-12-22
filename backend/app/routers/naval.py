"""Batalla naval's own routes: creating a table and moving (placing the ships, shooting).
Joining, the view and seat resets are every table game's (`/api/games/...`)."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends
from fastapi.openapi.models import Example

from app.games.naval.schemas import NavalCreate, NavalPlay, NavalView
from app.games.naval.session import NavalSession
from app.games.platform import as_kind
from app.games.schemas import GameCreated
from app.ratelimit import client_key, rate_limited
from app.routers.games import SeatToken, create_game, run_game

router = APIRouter(prefix="/naval", tags=["naval"])

CREATE_EXAMPLES: dict[str, Example] = {
    "bot": {
        "summary": "Against a bot",
        "value": {"seats": [{"kind": "human", "name": "Ana"}, {"kind": "bot", "level": "normal"}]},
    },
    "people": {
        "summary": "Two people, volleys with the paper game's ten ships",
        "value": {
            "tiros": "salva",
            "fleet": "cuaderno",
            "seats": [{"kind": "human"}, {"kind": "human"}],
        },
    },
}

PLAY_EXAMPLES: dict[str, Example] = {
    "colocar": {
        "summary": "Place the five ships, one per row, from A1 down",
        "value": {
            "kind": "colocar",
            "ships": [
                {"kind": "portaaviones", "cell": 0, "down": False},
                {"kind": "acorazado", "cell": 20, "down": False},
                {"kind": "crucero", "cell": 40, "down": False},
                {"kind": "submarino", "cell": 60, "down": False},
                {"kind": "destructor", "cell": 89, "down": True},
            ],
        },
    },
    "tirar": {"summary": "Shoot at B7", "value": {"kind": "tirar", "cells": [16]}},
}


@router.post(
    "",
    status_code=201,
    dependencies=[rate_limited("games")],
    summary="Create a batalla naval game",
    responses={
        429: {"description": "Too many requests, or this address has 3 games open"},
        503: {"description": "Too many games running"},
    },
)
def new_game(
    body: Annotated[NavalCreate, Body(openapi_examples=CREATE_EXAMPLES)],
    creator: Annotated[str, Depends(client_key)],
) -> GameCreated:
    """A new partida: two seats (bots with a `level`: `facil`, `normal`, `dificil`), `tiros` (a
    turn's shots: `uno`, `repite` after a hit, or a `salva` of one per ship afloat), `fleet`
    (`clasica`: five ships; `cuaderno`: the paper game's ten) and `touching`, whether a fleet's
    ships may touch. Human seats are taken with `POST /api/games/{game_id}/join`; the partida
    starts once all of them are."""
    return create_game(body, creator)


@router.post(
    "/{game_id}/play",
    summary="Place the ships or shoot",
    responses={400: {"description": "Not a legal move now"}},
)
def play(
    game_id: str,
    body: Annotated[NavalPlay, Body(openapi_examples=PLAY_EXAMPLES)],
    token: SeatToken,
) -> NavalView:
    """`colocar`: the whole fleet in `ships`, once; both players place at the same time.
    `tirar`: fire at `cells` of the rival's waters, as many as the view's `volley`. A cell is a
    number, row by row: 0 is A1, 16 is B7, 99 is J10. The rival's ships are never in the view
    until they are sunk or the partida is over. Another game's table is 404 here."""
    return run_game(game_id, lambda g: as_kind(g, NavalSession).play(token, body), body.since)
