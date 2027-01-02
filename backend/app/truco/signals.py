"""Signals oficiales (cap. 14, Annex C).

A signal may be truthful or false (C.1): the engine never checks it against the cards.
- Strict mode: `ActionKind.SIGNAL` is a free action of the player to act. Each teammate notices
  it and each rival detects it with configurable probabilities.
- Interactive mode: a timed `SignalEvent` on a body spot of the signaller's avatar, aimed at a
  teammate. Everyone at the table may see it (14.4); noticing it is up to the players.
"""

from dataclasses import dataclass
from enum import StrEnum


class Signal(StrEnum):
    # Numbered as in C.2. There is no 08, 09, 10 (figures) or 11 (no truco cards): see C.3.
    ANCHO_OF_SWORDS = "signal_01"  # raise both eyebrows
    ANCHO_OF_CLUBS = "signal_02"  # wink the right eye
    SEVEN_OF_SWORDS = "signal_03"  # pull the corner of the mouth to the right
    SEVEN_OF_COINS = "signal_04"  # pull the corner of the mouth to the left
    THREE = "signal_05"  # bite the lower lip softly
    TWO = "signal_06"  # pucker the lips (a kiss)
    FALSE_ANCHO = "signal_07"  # open the mouth a little
    GOOD_ENVIDO = "signal_12"  # wrinkle the nose


class BodySpot(StrEnum):
    EYEBROWS = "eyebrows"
    RIGHT_EYE = "right_eye"
    RIGHT_MOUTH_CORNER = "right_mouth_corner"
    LEFT_MOUTH_CORNER = "left_mouth_corner"
    LOWER_LIP = "lower_lip"
    LIPS = "lips"
    MOUTH = "mouth"
    NOSE = "nose"


# Where each gesture can be made. Right and left are from the signaller's view (C.1).
SPOTS: dict[Signal, tuple[BodySpot, ...]] = {
    Signal.ANCHO_OF_SWORDS: (BodySpot.EYEBROWS,),
    Signal.ANCHO_OF_CLUBS: (BodySpot.RIGHT_EYE,),
    Signal.SEVEN_OF_SWORDS: (BodySpot.RIGHT_MOUTH_CORNER,),
    Signal.SEVEN_OF_COINS: (BodySpot.LEFT_MOUTH_CORNER,),
    Signal.THREE: (BodySpot.LOWER_LIP,),
    Signal.TWO: (BodySpot.LIPS,),
    Signal.FALSE_ANCHO: (BodySpot.MOUTH,),
    Signal.GOOD_ENVIDO: (BodySpot.NOSE,),
}


@dataclass(frozen=True)
class SignalSeen:
    """Strict mode: a signal that reached an observer."""

    seat: int  # who made it
    signal: Signal
    round: int  # 0-based round in which it was made


@dataclass(frozen=True)
class SignalEvent:
    """Interactive mode: a signal shown on the signaller's avatar for a while."""

    seat: int
    signal: Signal
    spot: BodySpot
    start_ms: int
    duration_ms: int
    target: int | None = None  # the teammate it is aimed at, if any

    def __post_init__(self) -> None:
        if self.spot not in SPOTS[self.signal]:
            raise ValueError(f"{self.signal} is not made on the {self.spot}")
        if self.duration_ms <= 0:
            raise ValueError("a signal must last some time")
