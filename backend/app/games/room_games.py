"""What a room needs to know of each game (app/games/room.py): how many places its options
make, whether they are two teams, and the table it becomes. A game's
rooms need nothing else, so a new game adds one `RoomGame` here."""

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Any

from app.canasta.game import Config as CanastaConfig
from app.domino.game import Config as DominoConfig
from app.escoba.game import Config as EscobaConfig
from app.escoba.game import EscobaFormat
from app.games import create
from app.games.canasta.schemas import CanastaCreate, CanastaOptions, CanastaSeatSetup
from app.games.casita.schemas import CasitaCreate, CasitaSeatSetup
from app.games.chancho.schemas import ChanchoCreate, ChanchoSeatSetup
from app.games.chinchon.schemas import ChinchonCreate, ChinchonSeatSetup
from app.games.conga.schemas import CongaCreate, CongaSeatSetup
from app.games.domino.schemas import DominoCreate, DominoOptions, DominoSeatSetup
from app.games.escoba.schemas import EscobaCreate, EscobaOptions, EscobaSeatSetup
from app.games.generala.schemas import GeneralaCreate, GeneralaSeatSetup
from app.games.naval.schemas import NavalCreate, NavalOptions, NavalSeatSetup
from app.games.palabras.schemas import PalabrasCreate, PalabrasSeatSetup
from app.games.platform import GameError, TableGame
from app.games.poker.schemas import PokerCreate, PokerSeatSetup
from app.games.room_schemas import (
    CasitaRoomOptions,
    ChanchoRoomOptions,
    ChinchonRoomOptions,
    CongaRoomOptions,
    GeneralaRoomOptions,
    PalabrasRoomOptions,
    PokerRoomOptions,
    RoomBot,
    RoomOptions,
)
from app.games.schemas import GameCreate, GameOptions, SeatSetup
from app.naval.game import PLAYERS as NAVAL_PLAYERS
from app.truco.config import PLAYERS


@dataclass(frozen=True)
class Sitter:
    """Who takes a place of the game: a person, or a bot as the host chose it."""

    name: str
    character: Any
    bot: RoomBot | None = None


@dataclass(frozen=True)
class RoomGame:
    places: Callable[[Any], int]
    teams: Callable[[Any], bool]  # two teams, on alternate places; else everyone alone
    body: Callable[[Any, Sequence[Sitter]], create.Create]


def _truco_body(options: GameOptions, sitters: Sequence[Sitter]) -> GameCreate:
    seats = [
        SeatSetup(
            kind=s.bot.kind if s.bot else "human",
            name=s.name,
            character=s.character,
            bot_preset=s.bot.bot_preset if s.bot else None,
            client_bot=s.bot.client_bot if s.bot else None,
            marker=s.bot.marker if s.bot else None,
        )
        for s in sitters
    ]
    return GameCreate(**options.model_dump(), seats=seats)


def _card_seat(s: Sitter, party: bool) -> dict[str, Any]:
    """A seat of the other card games. Their client-side bots don't play Modo Fiesta: there
    they sit as the server's strongest level."""
    seat: dict[str, Any] = {"kind": "human", "name": s.name, "character": s.character}
    if s.bot is None:
        return seat
    seat |= {"kind": s.bot.kind, "level": s.bot.level, "marker": s.bot.marker}
    if s.bot.kind == "client_bot":
        if party:
            seat |= {"kind": "bot", "level": "dificil"}
        else:
            seat["client_bot"] = s.bot.client_bot
    return seat


def _escoba_body(options: EscobaOptions, sitters: Sequence[Sitter]) -> EscobaCreate:
    party = options.party is not None
    seats = [EscobaSeatSetup(**_card_seat(s, party)) for s in sitters]
    return EscobaCreate(**options.model_dump(), seats=seats)


def _chinchon_body(options: ChinchonRoomOptions, sitters: Sequence[Sitter]) -> ChinchonCreate:
    party = options.party is not None
    seats = [ChinchonSeatSetup(**_card_seat(s, party)) for s in sitters]
    return ChinchonCreate(**options.model_dump(exclude={"players"}), seats=seats)


def _conga_body(options: CongaRoomOptions, sitters: Sequence[Sitter]) -> CongaCreate:
    seats = []
    for s in sitters:
        if s.bot is not None and s.bot.kind == "client_bot":
            raise GameError("conga has no client-side bots")
        seats.append(CongaSeatSetup(**_card_seat(s, False)))
    return CongaCreate(**options.model_dump(exclude={"players"}), seats=seats)


def _chancho_body(options: ChanchoRoomOptions, sitters: Sequence[Sitter]) -> ChanchoCreate:
    seats = []
    for s in sitters:
        if s.bot is not None and s.bot.kind == "client_bot":
            raise GameError("chancho va has no client-side bots")
        seats.append(ChanchoSeatSetup(**_card_seat(s, False)))
    return ChanchoCreate(**options.model_dump(exclude={"players"}), seats=seats)


def _casita_body(options: CasitaRoomOptions, sitters: Sequence[Sitter]) -> CasitaCreate:
    seats = []
    for s in sitters:
        if s.bot is not None and s.bot.kind == "client_bot":
            raise GameError("casita robada has no client-side bots")
        seats.append(CasitaSeatSetup(**_card_seat(s, False)))
    return CasitaCreate(**options.model_dump(exclude={"players"}), seats=seats)


def _domino_body(options: DominoOptions, sitters: Sequence[Sitter]) -> DominoCreate:
    seats = []
    for s in sitters:
        if s.bot is not None and s.bot.kind == "client_bot":
            raise GameError("dominó has no client-side bots")
        seats.append(DominoSeatSetup(**_card_seat(s, False)))
    return DominoCreate(**options.model_dump(), seats=seats)


def _palabras_body(options: PalabrasRoomOptions, sitters: Sequence[Sitter]) -> PalabrasCreate:
    seats = []
    for s in sitters:
        if s.bot is not None and s.bot.kind == "client_bot":
            raise GameError("the word game has no client-side bots")
        seats.append(PalabrasSeatSetup(**_card_seat(s, False)))
    return PalabrasCreate(**options.model_dump(exclude={"players"}), seats=seats)


def _generala_body(options: GeneralaRoomOptions, sitters: Sequence[Sitter]) -> GeneralaCreate:
    seats = []
    for s in sitters:
        if s.bot is not None and s.bot.kind == "client_bot":
            raise GameError("generala has no client-side bots")
        seats.append(GeneralaSeatSetup(**_card_seat(s, False)))
    return GeneralaCreate(**options.model_dump(exclude={"players"}), seats=seats)


def _canasta_body(options: CanastaOptions, sitters: Sequence[Sitter]) -> CanastaCreate:
    seats = []
    for s in sitters:
        if s.bot is not None and s.bot.kind == "client_bot":
            raise GameError("canasta has no client-side bots")
        seats.append(CanastaSeatSetup(**_card_seat(s, False)))
    return CanastaCreate(**options.model_dump(), seats=seats)


def _naval_body(options: NavalOptions, sitters: Sequence[Sitter]) -> NavalCreate:
    seats = []
    for s in sitters:
        if s.bot is not None and s.bot.kind == "client_bot":
            raise GameError("batalla naval has no client-side bots")
        seats.append(NavalSeatSetup(**_card_seat(s, False)))
    return NavalCreate(**options.model_dump(), seats=seats)


def _poker_body(options: PokerRoomOptions, sitters: Sequence[Sitter]) -> PokerCreate:
    seats = []
    for s in sitters:
        if s.bot is not None and s.bot.kind == "client_bot":
            raise GameError("poker has no client-side bots")
        seats.append(PokerSeatSetup(**_card_seat(s, False)))
    return PokerCreate(**options.model_dump(exclude={"players"}), seats=seats)


TRUCO = RoomGame(
    places=lambda o: PLAYERS.get(o.format, 6),
    teams=lambda o: True,
    body=_truco_body,
)
ESCOBA = RoomGame(
    places=lambda o: EscobaConfig(o.format, o.target).players,
    teams=lambda o: o.format == EscobaFormat.PAREJAS,
    body=_escoba_body,
)
CHINCHON = RoomGame(places=lambda o: o.players, teams=lambda o: False, body=_chinchon_body)
CONGA = RoomGame(places=lambda o: o.players, teams=lambda o: False, body=_conga_body)
CHANCHO = RoomGame(places=lambda o: o.players, teams=lambda o: False, body=_chancho_body)
CASITA = RoomGame(places=lambda o: o.players, teams=lambda o: False, body=_casita_body)
DOMINO = RoomGame(
    places=lambda o: DominoConfig(o.format, o.target).players,
    teams=lambda o: DominoConfig(o.format, o.target).pairs,
    body=_domino_body,
)
PALABRAS = RoomGame(places=lambda o: o.players, teams=lambda o: False, body=_palabras_body)
GENERALA = RoomGame(places=lambda o: o.players, teams=lambda o: False, body=_generala_body)
CANASTA = RoomGame(
    places=lambda o: CanastaConfig(o.format, o.target).players,
    teams=lambda o: CanastaConfig(o.format, o.target).pairs,
    body=_canasta_body,
)
NAVAL = RoomGame(places=lambda o: NAVAL_PLAYERS, teams=lambda o: False, body=_naval_body)
POKER = RoomGame(places=lambda o: o.players, teams=lambda o: False, body=_poker_body)


def rules(options: RoomOptions) -> RoomGame:
    match options:
        case EscobaOptions():
            return ESCOBA
        case ChinchonRoomOptions():
            return CHINCHON
        case CongaRoomOptions():
            return CONGA
        case ChanchoRoomOptions():
            return CHANCHO
        case CasitaRoomOptions():
            return CASITA
        case DominoOptions():
            return DOMINO
        case PalabrasRoomOptions():
            return PALABRAS
        case GeneralaRoomOptions():
            return GENERALA
        case CanastaOptions():
            return CANASTA
        case NavalOptions():
            return NAVAL
        case PokerRoomOptions():
            return POKER
        case _:
            return TRUCO


def check(options: RoomOptions, bot: RoomBot | None = None) -> None:
    """Refuse options, or a bot, the game can't be played with, before it starts: whatever a
    table made with them would refuse. Raises `GameError`."""
    people = [Sitter("", None)] * (rules(options).places(options) - (bot is not None))
    try:
        table("", options, [*people, *([Sitter("", None, bot)] if bot else [])])
    except ValueError as e:
        raise GameError(str(e)) from e


def table(game_id: str, options: RoomOptions, sitters: Sequence[Sitter]) -> TableGame[Any]:
    return create.table(game_id, rules(options).body(options, sitters))
