"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[RoomSample({"players": 4, "pieces": 2, "blockades": False}, 4)],
    dealt="seats",
    move={"kind": "roll"},
)
