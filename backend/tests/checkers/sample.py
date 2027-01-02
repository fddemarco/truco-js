"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[RoomSample({"capture": "huff"}, 2)],
    dealt="pieces",
    move={"kind": "play", "path": [42, 35]},
)
