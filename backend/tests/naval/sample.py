"""How the tests of every game play this one (tests/samples.py)."""

from tests.samples import RoomSample, Sample

SAMPLE = Sample(
    rooms=[
        RoomSample({"tiros": "salva", "fleet": "cuaderno", "touching": True}, 2),
    ],
    dealt="placing",
    move={"kind": "tirar", "cells": [0]},
)
