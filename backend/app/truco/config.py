"""Rule modes, chosen when a tournament or a one-off game starts.

- Strict: a fixed, restricted set of moves for the RL bot and for players who want tight
  rules. Envido is resolved automatically, only the player in turn sings, and signals are a
  probabilistic action.
- Interactive: a simulated real table for multiplayer. Calls out of turn, irregular
  calls, free envido declarations with claims, cover, showing cards and timed signals.
  The engine acts as referee.

Formats, also chosen at the start and played in either mode:

- Rulebook: three against three, full table hands alternating with pica-pica (15.1).
- Full table: three against three, every full table hand (no pica-pica).
- Pairs pica pica: two against two, four seats, full table hands alternating with pica-pica
  as in the rulebook (15.1), two duels a hand. Not in the rulebook (a 3-3 table, 1.2):
  the same rules with two per team and two per side.
- Pairs: two against two, every full table hand (no pica-pica).
- Pica-pica: one against one, a whole match as a single duel: two seats, no partners,
  so no signals and no folding as a team; falta envido is what the leader lacks (11.3), not
  the 6 of a duel inside a pica-pica hand (15.x).
"""

from dataclasses import dataclass
from enum import StrEnum

from app.truco.scoring import RULEBOOK, Scoring


class RuleMode(StrEnum):
    STRICT = "strict"
    INTERACTIVE = "interactive"


class Format(StrEnum):
    RULEBOOK = "rulebook"
    FULL_TABLE = "full_table"
    PAIRS = "pairs"
    PAIRS_PICA_PICA = "pairs_pica_pica"
    PICA_PICA = "pica_pica"


# Every other format seats 6.
PLAYERS = {Format.PICA_PICA: 2, Format.PAIRS: 4, Format.PAIRS_PICA_PICA: 4}
# Full table hands alternating with pica-pica (15.1).
MIXED_FORMATS = (Format.RULEBOOK, Format.PAIRS_PICA_PICA)


@dataclass(frozen=True)
class GameConfig:
    mode: RuleMode = RuleMode.STRICT
    signal_notice_p: float = 0.8  # strict: chance that each teammate notices a signal
    signal_leak_q: float = 0.15  # strict: chance that each rival detects it
    signal_error_e: float = 0.0  # strict: chance that an observer misreads it as another signal
    signals_per_turn: int = 3  # strict: signals each player may make between two moves of the game
    signals_off_turn: bool = (
        False  # strict: active players may make signals while others are to act
    )
    scoring: Scoring = RULEBOOK  # match length and call points (both modes)
    format: Format = Format.RULEBOOK

    @property
    def players(self) -> int:
        """Seats at the table: 6, 4 two against two, or 2 one against one (pica-pica)."""
        return PLAYERS.get(self.format, 6)

    @property
    def partners(self) -> bool:
        """Each player has teammates (signals, team fold); not one against one."""
        return self.players > 2

    @property
    def mixed(self) -> bool:
        """Full table hands alternate with pica-pica (15.1): the rulebook, three or two a side."""
        return self.format in MIXED_FORMATS

    @property
    def interactive(self) -> bool:
        return self.mode == RuleMode.INTERACTIVE
