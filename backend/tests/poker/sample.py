"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"players": 5, "stack": 4000, "pace": 12}, 5),
    ],
    move={"kind": "igualar"},
)
