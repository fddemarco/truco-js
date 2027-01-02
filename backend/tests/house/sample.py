"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"players": 3, "target": 2}, 3),
    ],
    move={"kind": "discard", "card": {"number": 1, "suit": "coin"}},
)
