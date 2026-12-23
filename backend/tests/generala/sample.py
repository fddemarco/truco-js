"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"players": 6, "doble": False}, 6),
    ],
    dealt="boxes",
    move={"kind": "tirar"},
)
