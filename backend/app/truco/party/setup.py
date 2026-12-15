"""What a Modo Fiesta game is set up with (no engine imports, so `GameConfig` can hold it).

See `docs/party-mode.md`.
"""

from dataclasses import dataclass
from enum import StrEnum


class Intensity(StrEnum):
    """How much the run's modifiers may swing the partido: their powers' sum (party-mode §2.2)."""

    SUAVE = "suave"
    NORMAL = "normal"
    CAOS = "caos"


@dataclass(frozen=True)
class PartySetup:
    intensity: Intensity = Intensity.NORMAL
    # Only these modifiers may be drawn (ids from the catalogue); None: every one that fits.
    modifiers: tuple[str, ...] | None = None
    seed: int | None = None  # the run's own stream: the deck and every party draw
