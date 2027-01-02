"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"format": "pairs", "target": 2000}, 4, teams=True),
        RoomSample({"format": "heads_up"}, 2),
    ],
    dealt="my_tiles",
    table={"format": "heads_up"},
    move={"kind": "draw"},
)
