"""Turning a `GameCreate` into a table: seats (bots with their settings, characters, names) and
scoring, and the canto chains a game can score. No web or database imports, so the API
(`routers/games.py`) and the browser's offline games (`app/games/local.py`, run by Pyodide)
build games the same way. A saved bot is looked up through the caller's `saved_bot`.
"""

from collections.abc import Callable
from dataclasses import dataclass

from app.bots.settings import PRESETS, BotSettings
from app.games.characters import CHARACTER_NAMES, Character, Marker, assign_characters
from app.games.schemas import (
    ChainInfo,
    GameCreate,
    ModifierInfo,
    PartySetupModel,
    ScoringInfo,
    ScoringSetup,
    SeatSetup,
)
from app.games.session import GameError, Seat
from app.truco.config import GameConfig, RuleMode
from app.truco.envido import EnvidoCall
from app.truco.party.run import catalogue
from app.truco.party.setup import PartySetup
from app.truco.scoring import (
    REGLAMENTO,
    ChainPoints,
    Scoring,
    ScoringError,
    envido_chains,
    truco_chains,
)
from app.truco.truco import TrucoCall


class SetupError(GameError):
    """The game asked for can't be set up (HTTP 422)."""


@dataclass(frozen=True)
class SavedBot:
    """A bot saved on the server, as a game needs it."""

    name: str
    character: Character | None
    settings: BotSettings
    marker: Marker | None = None


SavedBotLookup = Callable[[int], SavedBot | None]


def _bot(
    setup: SeatSetup, saved_bot: SavedBotLookup
) -> tuple[str | None, Character | None, BotSettings, Marker | None]:
    """A saved bot keeps its name, character and marker; a preset plays as its seat's
    character."""
    if setup.bot_id is not None:
        saved = saved_bot(setup.bot_id)
        if saved is None:
            raise SetupError(f"Saved bot {setup.bot_id} not found")
        return saved.name, saved.character, saved.settings, saved.marker
    preset = next((p for p in PRESETS if p.key == (setup.bot_preset or PRESETS[0].key)), None)
    if preset is None:
        raise SetupError(f"Unknown bot preset {setup.bot_preset!r}")
    return None, None, preset.settings, None


def seats(body: GameCreate, saved_bot: SavedBotLookup) -> list[Seat]:
    """The table's seats: characters assigned without repeats, names defaulted."""
    bots = {i: _bot(s, saved_bot) for i, s in enumerate(body.seats) if s.kind == "bot"}
    for s in body.seats:
        if s.kind == "client_bot" and not s.client_bot:
            raise SetupError("a client_bot seat needs its client_bot name")
    wanted = [s.character or (bots[i][1] if i in bots else None) for i, s in enumerate(body.seats)]
    characters = assign_characters(wanted)
    out = []
    for i, setup in enumerate(body.seats):
        character = characters[i]
        if i in bots:
            saved_name, _, settings, saved_marker = bots[i]
            name = setup.name.strip() or saved_name or CHARACTER_NAMES[character]
            marker = setup.marker or saved_marker
            out.append(Seat("bot", name, character, settings, marker=marker))
        elif setup.kind == "client_bot":
            name = setup.name.strip() or CHARACTER_NAMES[character]
            out.append(
                Seat("bot", name, character, client_bot=setup.client_bot, marker=setup.marker)
            )
        else:
            name = setup.name.strip() or f"Jugador {i + 1}"
            out.append(Seat("human", name, character))
    return out


def scoring(setup: ScoringSetup | None) -> Scoring:
    if setup is None:
        return REGLAMENTO
    try:
        return Scoring.build(
            setup.target,
            [(c.chain, ChainPoints(c.quiero, c.no_quiero)) for c in setup.chains],
        )
    except ScoringError as e:
        raise SetupError(str(e)) from e


def party(body: GameCreate) -> PartySetup | None:
    """Modo Fiesta's setup: strict mode and server bots only for now (docs/party-mode.md §7)."""
    wanted: PartySetupModel | None = body.party
    if wanted is None:
        return None
    if body.mode != RuleMode.STRICT:
        raise SetupError("Modo Fiesta is played in strict mode only")
    if any(s.kind == "client_bot" for s in body.seats):
        raise SetupError("client-side bots don't play Modo Fiesta yet")
    known = {m.id for m in catalogue()}
    unknown = sorted(set(wanted.modifiers or ()) - known)
    if unknown:
        raise SetupError(f"Unknown modifiers: {', '.join(unknown)}")
    modifiers = tuple(wanted.modifiers) if wanted.modifiers is not None else None
    return PartySetup(intensity=wanted.intensity, modifiers=modifiers, seed=wanted.seed)


def party_catalogue() -> list[ModifierInfo]:
    """Every Modo Fiesta modifier with its scope, kind, grant and power."""
    return [
        ModifierInfo(
            id=m.id,
            scope=m.scope.value,
            kind=m.kind.value,
            grant=m.grant.value,
            power=m.power,
            rarity=m.rarity(),
            partners_only=m.partners_only,
            passive=m.passive,
            manos=m.manos,
        )
        for m in catalogue()
    ]


def config(body: GameCreate) -> GameConfig:
    try:
        return GameConfig(
            mode=body.mode, format=body.format, scoring=scoring(body.scoring), party=party(body)
        )
    except SetupError:
        raise
    except GameError as e:
        raise SetupError(str(e)) from e


def team_names(body: GameCreate) -> tuple[str, str] | None:
    return (body.team_names[0], body.team_names[1]) if body.team_names else None


def scoring_info() -> ScoringInfo:
    """Every canto chain a game can give points to, with the reglamento's points."""
    chains = []
    for chain in envido_chains():
        calls = [EnvidoCall(c) for c in chain]
        falta = calls[-1] == EnvidoCall.FALTA_ENVIDO
        quiero = (
            None
            if falta
            else REGLAMENTO.envido_points(calls, True, pica_pica=False, scores=(0, 0), winner=0)
        )
        no_quiero = REGLAMENTO.envido_points(calls, False, pica_pica=False, scores=(0, 0), winner=0)
        chains.append(
            ChainInfo(family="envido", chain=list(chain), quiero=quiero, no_quiero=no_quiero)
        )
    for chain in truco_chains():
        calls = [TrucoCall(c) for c in chain]
        chains.append(
            ChainInfo(
                family="truco",
                chain=list(chain),
                quiero=REGLAMENTO.truco_quiero(calls),
                no_quiero=REGLAMENTO.truco_no_quiero(calls, calls[:-1]),
            )
        )
    return ScoringInfo(target=REGLAMENTO.target, chains=chains)
