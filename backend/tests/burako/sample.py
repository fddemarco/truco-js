"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"format": "parejas", "target": 2000}, 4, teams=True),
        RoomSample({"format": "mano_a_mano"}, 2),
    ],
    dealt="my_tiles",
    table={"format": "mano_a_mano"},
    move={"kind": "robar"},
)
