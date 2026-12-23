"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"players": 4, "deck": 48, "limit": 70, "reenganche": False}, 4),
    ],
    move={"kind": "robar", "source": "mazo"},
)
