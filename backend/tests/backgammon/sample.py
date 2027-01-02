"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"target": 5, "with_cube": True}, 2),
    ],
    dealt="game",
    move={"kind": "roll"},
)
