"""Ludo's board: where a token that has advanced so many steps stands.

A token's place is its step, the same count for every colour: 0 in its casa, 1 on its salida, up
to 51 on the shared track, 52 to 56 on its recta final and 57 on the meta. Two colours meet only
on the track, whose 52 squares are numbered from the first arm's salida in the direction of play.
"""

ARMS = 4
TRACK = 52  # (L1.1)
ARM = TRACK // ARMS  # from one salida to the next
CASA, SALIDA = 0, 1
LAST = TRACK - 1  # the last step on the track: the square after it is behind the salida
META = LAST + 6  # five squares of recta final, and the meta (L1.1)
STAR = 8  # squares from a salida to its star (L1.4)

SAFE = frozenset(square for arm in range(ARMS) for square in (arm * ARM, arm * ARM + STAR))


def square(arm: int, step: int) -> int | None:
    """The track's square under a token of `arm`; None off the track."""
    return (arm * ARM + step - 1) % TRACK if SALIDA <= step <= LAST else None


def advance(step: int, die: int) -> int | None:
    """Where the die takes a token, whoever is in the way; None if it can't use it."""
    if step == CASA:
        return SALIDA if die == 6 else None  # (L3.2)
    return step + die if step + die <= META else None  # (L6.2)
