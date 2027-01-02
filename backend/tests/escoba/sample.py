"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"format": "heads_up", "target": 15}, 2),
        RoomSample({"format": "three"}, 3),
        RoomSample({"format": "pairs"}, 4, teams=True),
        RoomSample({"format": "four"}, 4),
    ],
    table={"format": "heads_up"},
    move={"card": {"number": 1, "suit": "coin"}, "take": []},
)
