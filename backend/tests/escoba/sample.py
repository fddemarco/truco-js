"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"format": "mano_a_mano", "target": 15}, 2),
        RoomSample({"format": "tres"}, 3),
        RoomSample({"format": "parejas"}, 4, teams=True),
        RoomSample({"format": "cuatro"}, 4),
    ],
    table={"format": "mano_a_mano"},
    move={"card": {"number": 1, "suit": "oro"}, "take": []},
)
