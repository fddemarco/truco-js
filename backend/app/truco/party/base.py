"""The modifier plug-in interface and its registry (docs/party-mode.md §1.3, §3).

A modifier is one class: its metadata as class attributes and the hooks it needs as methods. Every
hook has a neutral default, so a modifier overrides only what it changes. Register it with
`@register` and import its module in `party/modifiers/__init__.py`; the draft, the reveals, the
grants, the engine's hooks and the API's catalogue pick it up from `REGISTRY`.

Which hooks run when:
- `on_reveal(match)`: an instant, once, when it is revealed (before the deal).
- `on_deal(mano)`: every deal while active (stages and permanents), or the deal right after its
  reveal (instants). It may change the dealt cards through `ManoParty`.
- Rules (stages, permanents, a charge's effect for the mano, passive charges): `rank`, `tanto`,
  `envido_points`, `truco_points`, `hand_winner`, `allows`, `sena_chance`.
- Charges: `uses(contest, seat)` lists the legal `usar_poder` actions, `use(...)` applies one.
- `on_contest(contest, mano)`: once, when the mano's first contest starts (flor, Pasala).
- `after_ronda(contest, winner, mano)`: a ronda closed and the mano goes on (Rebobinar).
- Reactions: a modifier may stop the mano for one player's choice (`ManoParty.ask`); that
  player's legal moves are then only the `Reaction`'s options, and `react(...)` gets the answer.

Instances carry their `team` (who received it, None for the whole table) and, for an effect
that a charge leaves on the mano, the `seat` that used it and its `target`.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum
from typing import TYPE_CHECKING, ClassVar, Literal

from app.truco.cards import Card

if TYPE_CHECKING:
    from app.truco.config import GameConfig
    from app.truco.envido import EnvidoCall
    from app.truco.hand import Action, Contest
    from app.truco.match import Match
    from app.truco.party.mano import ManoParty


Rarity = Literal["comun", "rara", "legendaria"]


class Scope(StrEnum):
    """Who a modifier affects (party-mode §1.4)."""

    JUGADOR = "jugador"
    EQUIPO = "equipo"
    MESA = "mesa"


class Kind(StrEnum):
    """How long it lasts (party-mode §1.3)."""

    INSTANTANEO = "instantaneo"  # once, at the reveal or the deal right after it
    CARGA = "carga"  # a one-use power, held until used or the partido ends
    ETAPA = "etapa"  # a rule until the next reveal replaces it
    PERMANENTE = "permanente"  # until the end; stacks with the stage


class Grant(StrEnum):
    """Who receives it (party-mode §1.4)."""

    SORTEO = "sorteo"  # one team, drawn with odds favouring the trailing team
    AMBOS = "ambos"  # each team gets one
    MESA = "mesa"  # everyone


@dataclass(frozen=True)
class TrucoOutcome:
    """How the truco part of a mano ended, for `truco_points`."""

    winner: int  # team
    rejected: bool  # the last truco canto got no quiero (or the team left with it pending)
    accepted: int  # truco levels querido
    sung: int  # truco levels sung
    starter: int | None  # the team that sang the first truco this mano


class Modifier:
    id: ClassVar[str]
    scope: ClassVar[Scope]
    kind: ClassVar[Kind]
    power: ClassVar[int]  # 1-5 (party-mode §2.1)
    grant: ClassVar[Grant]
    partners_only: ClassVar[bool] = False  # needs teammates (2 v 2 or 3 v 3)
    manos: ClassVar[int | None] = None  # a stage that lasts this many manos (else until replaced)
    passive: ClassVar[bool] = False  # a charge the engine applies by itself (no action)
    order: ClassVar[int] = 0  # rule hooks run in this order: additions (0) before products (10)
    secret: ClassVar[bool] = False  # the table learns the team that used it, not the player
    shields: ClassVar[bool] = False  # a held charge that can stop a rival power (Escudo)
    right: ClassVar[str | None] = None  # once revealed, a move every player has (`rights`)
    family: ClassVar[str | None] = None  # at most one modifier of a family in a run's deck

    def __init__(
        self, team: int | None = None, seat: int | None = None, target: int | None = None
    ) -> None:
        self.team = team
        self.seat = seat
        self.target = target

    def __repr__(self) -> str:
        return f"{type(self).__name__}(team={self.team}, seat={self.seat}, target={self.target})"

    @classmethod
    def available(cls, config: GameConfig) -> bool:
        """Whether it can be drawn for this table."""
        return config.partners or not cls.partners_only

    @classmethod
    def rarity(cls) -> Rarity:
        return "comun" if cls.power <= 2 else "rara" if cls.power == 3 else "legendaria"

    # --- reveal and deal ----------------------------------------------------------------

    def on_reveal(self, match: Match) -> None:
        """An instant's effect on the partido (the score), before the deal."""

    def on_deal(self, mano: ManoParty) -> None:
        """Change the deal or what the table knows of it."""

    def on_contest(self, contest: Contest, mano: ManoParty) -> None:
        """The mano's first contest has started: score at once or ask players to choose."""

    def after_ronda(self, contest: Contest, winner: int | None, mano: ManoParty) -> None:
        """A ronda closed (won by team `winner`, None for a parda) and the mano goes on."""

    # --- rules --------------------------------------------------------------------------

    def rank(self, card: Card, rank: int) -> int:
        """The card's truco rank (Anexo A; higher wins)."""
        return rank

    def tanto(self, seat: int, value: int) -> int:
        """`seat`'s tanto for the envido (11.1)."""
        return value

    def envido_points(self, points: int, calls: Sequence[EnvidoCall], accepted: bool) -> int:
        return points

    def truco_points(self, points: int, outcome: TrucoOutcome, mano: ManoParty) -> int:
        """The points of the truco part of the mano (the mano's 1 point without truco)."""
        return points

    def hand_winner(self, results: Sequence[int | None], mano_team: int) -> int | None | bool:
        """The mano's winner from the rondas so far; False to leave it to the rules (7.6)."""
        return False

    def allows(self, contest: Contest, seat: int, action: Action) -> bool:
        return True

    def sena_chance(self, seat: int, observer: int, chance: float) -> float:
        """Strict: the chance that `observer` notices a seña of `seat`."""
        return chance

    # --- charges ------------------------------------------------------------------------

    def uses(self, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        """The `usar_poder` actions `seat` (holding this charge) may make now."""
        return []

    def use(self, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        """Apply one of `uses`; the charge is spent by the caller."""

    @classmethod
    def rights(cls, contest: Contest, seat: int, mano: ManoParty) -> list[Action]:
        """A revealed modifier's moves for every player (`right` names them), on their turn."""
        return []

    @classmethod
    def exercise(cls, contest: Contest, seat: int, action: Action, mano: ManoParty) -> None:
        """Apply one of `rights`."""

    def offer(
        self,
        contest: Contest,
        target: int,
        seat: int,
        action: Action,
        charge: Modifier,
        mano: ManoParty,
    ) -> None:
        """A shield held by `target`'s team: ask them whether to stop `charge` (Escudo)."""

    def react(
        self, contest: Contest, seat: int, action: Action, mano: ManoParty, reaction: Reaction
    ) -> None:
        """The answer to a `Reaction` this modifier asked for."""


@dataclass
class Reaction:
    """The mano waits for `seat` to choose one of `options` (party-mode §4.1, reactions)."""

    seat: int
    power: str  # the modifier that asked
    options: list[Action]
    data: dict = field(default_factory=dict)  # what the modifier needs to finish


REGISTRY: dict[str, type[Modifier]] = {}


def register(cls: type[Modifier]) -> type[Modifier]:
    """Class decorator: add a modifier to the catalogue."""
    if cls.id in REGISTRY:
        raise ValueError(f"modifier {cls.id!r} registered twice")
    if not 1 <= cls.power <= 5:
        raise ValueError(f"{cls.id}: power must be 1-5")
    REGISTRY[cls.id] = cls
    return cls
