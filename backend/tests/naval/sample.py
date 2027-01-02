"""How the tests of every game play this one (tests/samples.py)."""

import random

from app.naval.board import Fleet, draw_fleet
from tests.samples import RoomSample, Sample

FLEET = draw_fleet(Fleet.NOTEBOOK, True, random.Random(1))

SAMPLE = Sample(
    rooms=[
        RoomSample({"firing": "salvo", "fleet": "notebook", "touching": True}, 2),
    ],
    dealt="placing",
    move={"kind": "fire", "cells": [0]},
    before={
        "kind": "place",
        "ships": [{"kind": s.kind, "cell": s.cell, "down": s.down} for s in FLEET],
    },
)
