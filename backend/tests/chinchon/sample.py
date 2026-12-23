"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"players": 3, "deck": 40, "limit": 101, "reenganche": True}, 3),
    ],
    move={"kind": "robar", "source": "mazo"},
)
