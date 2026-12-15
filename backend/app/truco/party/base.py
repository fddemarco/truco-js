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

Instances carry their `team` (who received it, None for the whole table) and, for an effect
that a charge leaves on the mano, the `seat` that used it and its `target`.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from enum import StrEnum
from typing import TYPE_CHECKING, ClassVar

from app.truco.cards import Card

if TYPE_CHECKING:
    from app.truco.config import GameConfig
    from app.truco.envido import EnvidoCall
    from app.truco.hand import Action, Contest
    from app.truco.match import Match
    from app.truco.party.mano import ManoParty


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
    def rarity(cls) -> str:
        return "comun" if cls.power <= 2 else "rara" if cls.power == 3 else "legendaria"

    # --- reveal and deal ----------------------------------------------------------------

    def on_reveal(self, match: Match) -> None:
        """An instant's effect on the partido (the score), before the deal."""

    def on_deal(self, mano: ManoParty) -> None:
        """Change the deal or what the table knows of it."""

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


REGISTRY: dict[str, type[Modifier]] = {}


def register(cls: type[Modifier]) -> type[Modifier]:
    """Class decorator: add a modifier to the catalogue."""
    if cls.id in REGISTRY:
        raise ValueError(f"modifier {cls.id!r} registered twice")
    if not 1 <= cls.power <= 5:
        raise ValueError(f"{cls.id}: power must be 1-5")
    REGISTRY[cls.id] = cls
    return cls
