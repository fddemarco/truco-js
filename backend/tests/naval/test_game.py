"""Batalla naval's rules (`app/naval/`). Cited as (N4.2) from
docs/reglamento-batalla-naval.md."""

import random

import pytest

from app.naval.board import (
    FLEETS,
    LENGTH,
    Fleet,
    Ship,
    ShipKind,
    around,
    beside,
    draw_fleet,
    halo,
    problem,
    spots,
)
from app.naval.game import Config, NavalError, Partida, Result, Tiros

K = ShipKind
# The classic fleet, one ship a row from A1: A1-A5, C1-C4, E1-E3, G1-G3 and I1-I2.
ROWS = tuple(Ship(kind, 20 * i) for i, kind in enumerate(FLEETS[Fleet.CLASICA]))


def cell(name: str) -> int:
    return "ABCDEFGHIJ".index(name[0]) * 10 + int(name[1:]) - 1


def cells(names: str) -> list[int]:
    return [cell(n) for n in names.split()]


def partida(first=0, ships=ROWS, **options) -> Partida:
    """Both fleets placed the same way, and `first` to shoot."""
    p = Partida(Config(**options), random.Random(1))
    p.deal()
    p.place(0, ships)
    p.place(1, ships)
    p.to_act = first
    return p


# --- the board and the fleets ---------------------------------------------------------------


def test_the_two_fleets():
    """N1.3."""
    assert [LENGTH[k] for k in FLEETS[Fleet.CLASICA]] == [5, 4, 3, 3, 2]
    assert [LENGTH[k] for k in FLEETS[Fleet.CUADERNO]] == [4, 3, 3, 2, 2, 2, 1, 1, 1, 1]


def test_cells_beside_and_around():
    assert around(cell("A1")) == set(cells("A2 B1 B2"))
    assert beside(cell("A10")) == set(cells("A9 B10"))
    assert halo(cells("J9 J10")) == set(cells("I8 I9 I10 J8"))
    assert len(around(cell("E5"))) == 8 and len(beside(cell("E5"))) == 4


def test_every_place_a_ship_fits():
    assert [len(spots(n)) for n in (1, 2, 3, 4, 5)] == [100, 180, 160, 140, 120]


@pytest.mark.parametrize(
    ("change", "error"),
    [
        ((), None),
        ((Ship(K.PORTAAVIONES, cell("A7")),), "off the board"),  # N2.2: A7 to A11
        ((Ship(K.PORTAAVIONES, cell("G10"), True),), "off the board"),
        ((Ship(K.PORTAAVIONES, -1),), "off the board"),
        ((Ship(K.PORTAAVIONES, cell("C3"), True),), "same cell"),  # N2.3
        ((Ship(K.PORTAAVIONES, cell("B1")),), "touch"),  # N2.4: along C1-C4
        ((Ship(K.PORTAAVIONES, cell("D5"), True),), "touch"),  # only at the corner of C4
        ((Ship(K.ACORAZADO, cell("A1")),), "every ship"),  # N2.1
    ],
)
def test_where_the_ships_may_go(change, error):
    """N2."""
    found = problem((*change, *ROWS[len(change) :]), Fleet.CLASICA, touching=False)
    assert found is None if error is None else error in (found or "")


def test_ships_may_touch_when_the_table_says_so():
    """N2.4."""
    close = (Ship(K.PORTAAVIONES, cell("B1")), *ROWS[1:])
    assert problem(close, Fleet.CLASICA, touching=True) is None
    assert problem(ROWS[:4], Fleet.CLASICA, touching=True)


@pytest.mark.parametrize("fleet", Fleet)
@pytest.mark.parametrize("touching", [True, False])
def test_a_fleet_at_random_is_legal(fleet, touching):
    rng = random.Random(3)
    for _ in range(20):
        assert problem(draw_fleet(fleet, touching, rng), fleet, touching) is None


# --- placing --------------------------------------------------------------------------------


def test_both_place_before_anyone_shoots():
    """N2.5, N3.1."""
    p = Partida(Config(), random.Random(1))
    with pytest.raises(NavalError, match="not now"):
        p.place(0, ROWS)
    p.deal()
    with pytest.raises(NavalError, match="already"):
        p.deal()
    assert p.placing == [0, 1]
    p.place(1, ROWS)
    assert p.placing == [0] and p.to_act is None
    with pytest.raises(NavalError, match="aren't placed"):
        p.fire(1, [0])
    with pytest.raises(NavalError, match="placed already"):
        p.place(1, ROWS)
    with pytest.raises(NavalError, match="touch"):
        p.place(0, (Ship(K.PORTAAVIONES, cell("B1")), *ROWS[1:]))
    p.place(0, tuple(reversed(ROWS)))
    assert p.waters[0].ships == ROWS  # the longest first, whatever the order they came in
    assert p.to_act in (0, 1)
    assert [e.kind for e in p.events] == ["reparto", "colocar", "colocar", "empieza"]


def test_either_may_shoot_first():
    """N3.1."""
    firsts = set()
    for seed in range(12):
        p = Partida(Config(), random.Random(seed))
        p.deal()
        p.place(0, ROWS)
        p.place(1, ROWS)
        firsts.add(p.to_act)
    assert firsts == {0, 1}


# --- shooting -------------------------------------------------------------------------------


def test_water_hit_and_sunk():
    """N5.1-N5.3."""
    p = partida()
    (hit,) = p.fire(0, cells("I1"))
    assert (hit.result, hit.ship) == (Result.TOCADO, None)
    (sunk,) = p.fire(0, cells("I2"))
    assert (sunk.result, sunk.ship) == (Result.HUNDIDO, ROWS[-1])
    (water,) = p.fire(0, cells("J10"))
    assert water.result == Result.AGUA and p.to_act == 1


def test_one_shot_a_turn():
    """N4.1: a hit gives nothing more."""
    p = partida(tiros=Tiros.UNO)
    p.fire(0, cells("A1"))
    assert p.to_act == 1
    p.fire(1, cells("J10"))
    assert p.to_act == 0


def test_a_hit_shoots_again():
    """N4.2."""
    p = partida(tiros=Tiros.REPITE)
    p.fire(0, cells("A1"))
    p.fire(0, cells("A2"))
    assert p.to_act == 0
    p.fire(0, cells("B8"))
    assert p.to_act == 1


def test_a_volley_has_a_shot_per_ship_afloat():
    """N4.3."""
    p = partida(tiros=Tiros.SALVA)
    assert p.volley(0) == 5
    with pytest.raises(NavalError, match="5 different"):
        p.fire(0, cells("A1"))
    with pytest.raises(NavalError, match="5 different"):
        p.fire(0, cells("A1 A1 A2 A3 A4"))
    shots = p.fire(0, cells("I1 I2 J10 A1 H9"))
    assert [s.result for s in shots] == ["tocado", "hundido", "agua", "tocado", "agua"]
    assert p.to_act == 1 and p.volley(1) == 4 and p.volley(0) == 5


def test_a_volley_is_smaller_when_fewer_cells_are_left():
    """N4.4."""
    p = partida(tiros=Tiros.SALVA)
    ship = {c for s in ROWS for c in s.cells}
    p.waters[1].shots = {c: c in ship for c in range(100) if c not in cells("A1 C1 E1")}
    assert p.volley(0) == 3
    p.fire(0, cells("A1 C1 E1"))
    assert p.winner == 0


@pytest.mark.parametrize("where", ["A1", "I3", "H2"])
def test_no_shot_where_all_is_known(where):
    """N3.3 (shot already), N5.4 (around a ship sunk)."""
    p = partida()
    for at in ("A1", "I1", "I2"):
        p.fire(0, cells(at))
    with pytest.raises(NavalError, match="nothing left"):
        p.fire(0, cells(where))
    assert p.waters[1].clear(False) == set(cells("H1 H2 H3 I3 J1 J2 J3"))


def test_around_a_ship_sunk_may_be_another_when_they_touch():
    """N5.4."""
    p = partida(touching=True)
    p.fire(0, cells("I1"))
    p.fire(0, cells("I2"))
    assert p.waters[1].clear(True) == frozenset()
    p.fire(0, cells("I3"))


def test_out_of_turn_and_off_the_board():
    p = partida()
    with pytest.raises(NavalError, match="not your turn"):
        p.fire(1, [0])
    with pytest.raises(NavalError, match="nothing left"):
        p.fire(0, [100])


def test_the_last_ship_sunk_ends_it():
    """N6.1, N6.2."""
    p = partida(tiros=Tiros.UNO)
    targets = sorted(c for s in ROWS for c in s.cells)
    for i, target in enumerate(targets):
        p.fire(0, [target])
        if i < len(targets) - 1:
            p.fire(1, [99 - i])
    assert p.finished and p.winner == 0 and p.to_act is None
    assert p.events[-1].kind == "resultado" and p.events[-1].seat == 0
    with pytest.raises(NavalError, match="over"):
        p.fire(1, [50])


def test_no_event_tells_where_a_ship_afloat_is():
    """N5.2, N5.5."""
    p = partida()
    p.fire(0, cells("A1"))
    assert all(s.ship is None for e in p.events for s in e.shots)
