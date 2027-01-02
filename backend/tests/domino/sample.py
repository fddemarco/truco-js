"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"format": "three", "target": 50}, 3),
        RoomSample({"format": "pairs"}, 4, teams=True),
    ],
    dealt="my_tiles",
    move={"kind": "draw"},
)
