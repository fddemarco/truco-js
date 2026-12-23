"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"players": 5, "eliminacion": True}, 5),
    ],
    people=3,  # its fewest: when one gives up two are left, so nobody wins
    move={"kind": "chancho"},
)
