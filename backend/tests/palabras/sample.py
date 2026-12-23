"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"players": 3, "lengua": "en", "assisted": True}, 3),
    ],
    dealt="my_rack",
    move={"kind": "pasar"},
)
