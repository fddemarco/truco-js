"""The tiles (P1) and the dictionaries (P5) of each language."""

import random
from collections import Counter

import pytest

from app.palabras.board import SIZE, SQUARES
from app.palabras.lexicon import common, lexicon, unsaid
from app.palabras.tiles import ALPHABET, COMODIN, TILES, Lengua, draw, letters


@pytest.mark.parametrize("lengua", Lengua)
def test_a_bag_has_84_tiles_two_of_them_comodines(lengua):
    tiles = TILES[lengua]
    assert len(tiles.bag()) == 84 and tiles.counts[COMODIN] == 2
    assert tiles.values[COMODIN] == 0
    assert all(tiles.values[t] > 0 for t in tiles.bag() if t != COMODIN)


def test_each_language_has_its_letters():
    assert "Ñ" in letters(Lengua.ES) and "Ñ" not in letters(Lengua.EN)
    # No tiles for K and W in Spanish: a comodín can still be one (P1.4).
    assert {"K", "W"} <= set(letters(Lengua.ES))
    assert not {"K", "W"} & set(TILES[Lengua.ES].bag())
    assert set(letters(Lengua.EN)) == set(ALPHABET) - {"Ñ"}


def test_drawing_takes_tiles_out_of_the_bag():
    bag = TILES[Lengua.ES].bag()
    whole = Counter(bag)
    drawn = draw(bag, 7, random.Random(1))
    assert len(drawn) == 7 and Counter(bag) + Counter(drawn) == whole
    assert len(draw(bag, 100, random.Random(1))) == 77 and bag == []


@pytest.mark.parametrize(
    ("lengua", "yes", "no"),
    [
        (
            Lengua.ES,
            # with vos and with tú, plurals and verbs, without accents (P5.4), added by hand
            "casa casas cantabamos queres quieres vosotros ñandu año ano pinguino pibe kiwi ex",
            # names, abbreviations (P5.2), verbs with pronouns attached (P5.3), English
            "madrid carlos km sr etc comerlo cantarle the house x",
        ),
        (
            Lengua.EN,
            "house houses qi za aa quizzes email played jinxes favourite",
            "london perro año mr qx x zzz",
        ),
    ],
)
def test_the_dictionaries_know_what_counts(lengua, yes, no):
    words = lexicon(lengua)
    assert [w for w in yes.split() if w not in words] == []
    assert [w for w in no.split() if w in words] == []
    assert "" not in words and "CASA?" not in words


@pytest.mark.parametrize(("lengua", "size"), [(Lengua.ES, 548_039), (Lengua.EN, 169_333)])
def test_the_dictionaries_are_whole(lengua, size):
    """Every word of the graph, counted through it."""
    words = lexicon(lengua)
    counted: dict[int, int] = {0: 0}

    def count(at: int) -> int:
        if at not in counted:
            counted[at] = sum(is_end + count(child) for _, child, is_end in words.node(at))
        return counted[at]

    assert count(1) == size


@pytest.mark.parametrize("lengua", Lengua)
def test_bots_know_common_words_and_never_say_slurs(lengua):
    few, many = common(lengua, 100), common(lengua, 20_000)
    assert len(few) == 100 and few < many
    assert sum(w in lexicon(lengua) for w in many) > 12_000
    assert unsaid(lengua) and all(w.isupper() for w in unsaid(lengua))


def test_the_board_turns_around_its_centre():
    turned = ["".join(col[::-1]) for col in zip(*SQUARES, strict=True)]
    assert turned == SQUARES and len(SQUARES) == SIZE
    # A pinwheel, not a mirror: its own layout.
    assert [row[::-1] for row in SQUARES] != SQUARES
    assert Counter("".join(SQUARES)) == {".": 132, "2": 16, "3": 8, "D": 9, "T": 4}
