"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[RoomSample({"comer": "soplar"}, 2)],
    dealt="pieces",
    move={"kind": "jugar", "path": [42, 35]},
)
