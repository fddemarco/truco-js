"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"players": 6, "double": False}, 6),
    ],
    dealt="boxes",
    move={"kind": "roll"},
)
