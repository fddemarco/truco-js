"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"format": "parejas", "target": 3000}, 4, teams=True),
        RoomSample({"format": "tres"}, 3),
    ],
    table={"format": "mano_a_mano"},
    move={"kind": "robar"},
)
