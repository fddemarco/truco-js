"""Rule modes, chosen when a tournament or a one-off game starts.

- Strict: a fixed, restricted set of moves for the RL bot and for players who want tight
  rules. Envido is resolved automatically, only the player in turn sings, and señas are a
  probabilistic action.
- Interactive: a simulated real table for multiplayer. Cantos fuera de turno, irregular
  cantos, free envido declarations with reclamos, tapar, showing cards and timed señas.
  The engine acts as referee.

Formats, also chosen at the start and played in either mode:

- Reglamento: three against three, manos redondas alternating with pica-pica (15.1).
- Redonda: three against three, every mano redonda (no pica-pica).
- Parejas pica-pica: two against two, four seats, manos redondas alternating with pica-pica
  as in the reglamento (15.1), two duelos a mano. Not in the reglamento (a 3-3 table, 1.2):
  the same rules with two per team and two per side.
- Parejas: two against two, every mano redonda (no pica-pica).
- Pica-pica: one against one, a whole partido as a single duelo: two seats, no partners,
  so no señas and no "nos vamos al mazo"; falta envido is what the leader lacks (11.3), not
  the 6 of a duelo inside a pica-pica mano (15.x).
"""

from dataclasses import dataclass
from enum import StrEnum

from app.truco.party.setup import PartySetup
from app.truco.scoring import REGLAMENTO, Scoring


class RuleMode(StrEnum):
    STRICT = "strict"
    INTERACTIVE = "interactive"


class Format(StrEnum):
    REGLAMENTO = "reglamento"
    REDONDA = "redonda"
    PAREJAS = "parejas"
    PAREJAS_PICA_PICA = "parejas_pica_pica"
    PICA_PICA = "pica_pica"


# Every other format seats 6.
PLAYERS = {Format.PICA_PICA: 2, Format.PAREJAS: 4, Format.PAREJAS_PICA_PICA: 4}
# Manos redondas alternating with pica-pica (15.1).
MIXED_FORMATS = (Format.REGLAMENTO, Format.PAREJAS_PICA_PICA)


@dataclass(frozen=True)
class GameConfig:
    mode: RuleMode = RuleMode.STRICT
    sena_notice_p: float = 0.8  # strict: chance that each teammate notices a seña
    sena_leak_q: float = 0.15  # strict: chance that each rival detects it
    sena_error_e: float = 0.0  # strict: chance that an observer misreads it as another seña
    senas_per_turn: int = 3  # strict: señas each player may make between two moves of the game
    senas_off_turn: bool = False  # strict: active players may make señas while others are to act
    scoring: Scoring = REGLAMENTO  # partido length and canto points (both modes)
    format: Format = Format.REGLAMENTO
    party: PartySetup | None = None  # Modo Fiesta (docs/party-mode.md); None: a normal partido

    @property
    def players(self) -> int:
        """Seats at the table: 6, 4 two against two, or 2 one against one (pica-pica)."""
        return PLAYERS.get(self.format, 6)

    @property
    def partners(self) -> bool:
        """Each player has teammates (señas, nos vamos al mazo); not one against one."""
        return self.players > 2

    @property
    def mixed(self) -> bool:
        """Manos redondas alternate with pica-pica (15.1): the reglamento, three or two a side."""
        return self.format in MIXED_FORMATS

    @property
    def interactive(self) -> bool:
        return self.mode == RuleMode.INTERACTIVE
