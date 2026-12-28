"""Turning a `GameCreate` into a table: seats (bots with their settings, characters, names) and
scoring, and the canto chains a game can score. No web or database imports, so the API
(`routers/games.py`) and the browser's offline games (`app/games/local.py`, run by Pyodide)
build games the same way.
"""

from dataclasses import replace

from app.bots.settings import PRESETS, BotSettings
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.platform import GameError, Seat
from app.games.schemas import (
    ChainInfo,
    FixedDeals,
    GameCreate,
    GameOptions,
    ModifierInfo,
    PartySetupModel,
    ScoringInfo,
    ScoringSetup,
    SeatSetup,
)
from app.truco.config import Format, GameConfig, RuleMode
from app.truco.envido import EnvidoCall
from app.truco.party.run import catalogue
from app.truco.party.setup import PartySetup
from app.truco.scoring import (
    REGLAMENTO,
    ChainPoints,
    PicaPicaRule,
    Scoring,
    ScoringError,
    envido_chains,
    truco_chains,
)
from app.truco.truco import TrucoCall


class SetupError(GameError):
    """The game asked for can't be set up (HTTP 422)."""


def _settings(setup: SeatSetup) -> BotSettings:
    """A bot seat's preset: it plays as its seat's character."""
    preset = next((p for p in PRESETS if p.key == (setup.bot_preset or PRESETS[0].key)), None)
    if preset is None:
        raise SetupError(f"Unknown bot preset {setup.bot_preset!r}")
    return preset.settings


def check_bot(setup: SeatSetup) -> BotSettings | None:
    """A bot seat's settings (None: a client-side bot, named by `client_bot`)."""
    if setup.kind == "bot":
        return _settings(setup)
    if not setup.client_bot:
        raise SetupError("a client_bot seat needs its client_bot name")
    return None


def seats(body: GameCreate) -> list[Seat]:
    """The table's seats: characters assigned without repeats, names defaulted."""
    bots = {i: check_bot(s) for i, s in enumerate(body.seats) if s.kind != "human"}
    characters = assign_characters([s.character for s in body.seats])
    out = []
    for i, setup in enumerate(body.seats):
        character = characters[i]
        if setup.kind == "bot":
            name = setup.name.strip() or CHARACTER_NAMES[character]
            out.append(Seat("bot", name, character, bots[i], marker=setup.marker))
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
            falta=setup.falta,
            flor=setup.flor,
            early_mazo=setup.early_mazo,
            pica_pica=setup.pica_pica,
        )
    except ScoringError as e:
        raise SetupError(str(e)) from e


def party(body: GameOptions) -> PartySetup | None:
    """Modo Fiesta's setup (docs/party-mode.md §7)."""
    wanted: PartySetupModel | None = body.party
    if wanted is None:
        return None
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


def config(body: GameOptions) -> GameConfig:
    try:
        config = GameConfig(
            mode=body.mode, format=body.format, scoring=scoring(body.scoring), party=party(body)
        )
        if not config.mixed:
            # No pica-pica manos: the table doesn't play by that variant, so it doesn't list it.
            config = replace(config, scoring=replace(config.scoring, pica_pica=PicaPicaRule.SUMA))
        return config
    except SetupError:
        raise
    except GameError as e:
        raise SetupError(str(e)) from e


def deals(body: GameCreate) -> FixedDeals | None:
    """A lesson's fixed cards, where they are allowed."""
    fixed = body.deals
    if fixed is None:
        return None
    if (
        body.format != Format.PICA_PICA
        or body.mode != RuleMode.STRICT
        or body.party is not None
        or sum(s.kind == "human" for s in body.seats) != 1
    ):
        raise SetupError("fixed deals are for one person against a bot, one against one, strict")
    for mano in [*fixed.manos, *([fixed.match_point] if fixed.match_point else [])]:
        if len({*mano[0], *mano[1]}) != 6:
            raise SetupError("a fixed deal repeats a card")
    return fixed


def team_names(body: GameOptions) -> tuple[str, str] | None:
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
