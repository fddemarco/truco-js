"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"format": "pairs", "target": 3000}, 4, teams=True),
        RoomSample({"format": "three"}, 3),
    ],
    table={"format": "heads_up"},
    move={"kind": "draw"},
)
