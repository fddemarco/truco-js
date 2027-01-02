"""The tiles (P1) and the dictionaries (P5) of each language."""

import random
from collections import Counter

import pytest

from app.wordboard.board import SIZE, SQUARES
from app.wordboard.lexicon import common, lexicon, unsaid
from app.wordboard.tiles import ALPHABET, JOKER, TILES, Language, draw, letters


@pytest.mark.parametrize("language", Language)
def test_a_bag_has_84_tiles_two_of_them_jokers(language):
    tiles = TILES[language]
    assert len(tiles.bag()) == 84 and tiles.counts[JOKER] == 2
    assert tiles.values[JOKER] == 0
    assert all(tiles.values[t] > 0 for t in tiles.bag() if t != JOKER)


def test_each_language_has_its_letters():
    assert "Ñ" in letters(Language.ES) and "Ñ" not in letters(Language.EN)
    # No tiles for K and W in Spanish: a joker can still be one (P1.4).
    assert {"K", "W"} <= set(letters(Language.ES))
    assert not {"K", "W"} & set(TILES[Language.ES].bag())
    assert set(letters(Language.EN)) == set(ALPHABET) - {"Ñ"}


def test_drawing_takes_tiles_out_of_the_bag():
    bag = TILES[Language.ES].bag()
    whole = Counter(bag)
    drawn = draw(bag, 7, random.Random(1))
    assert len(drawn) == 7 and Counter(bag) + Counter(drawn) == whole
    assert len(draw(bag, 100, random.Random(1))) == 77 and bag == []


@pytest.mark.parametrize(
    ("language", "yes", "no"),
    [
        (
            Language.ES,
            # with vos and with tú, plurals and verbs, without accents (P5.4), added by hand
            "casa casas cantabamos queres quieres vosotros ñandu año ano pinguino pibe kiwi ex",
            # names, abbreviations (P5.2), verbs with pronouns attached (P5.3), English
            "madrid carlos km sr etc comerlo cantarle the house x",
        ),
        (
            Language.EN,
            "house houses qi za aa quizzes email played jinxes favourite",
            "london perro año mr qx x zzz",
        ),
    ],
)
def test_the_dictionaries_know_what_counts(language, yes, no):
    words = lexicon(language)
    assert [w for w in yes.split() if w not in words] == []
    assert [w for w in no.split() if w in words] == []
    assert "" not in words and "CASA?" not in words


@pytest.mark.parametrize(("language", "size"), [(Language.ES, 548_039), (Language.EN, 169_333)])
def test_the_dictionaries_are_whole(language, size):
    """Every word of the graph, counted through it."""
    words = lexicon(language)
    counted: dict[int, int] = {0: 0}

    def count(at: int) -> int:
        if at not in counted:
            counted[at] = sum(is_end + count(child) for _, child, is_end in words.node(at))
        return counted[at]

    assert count(1) == size


@pytest.mark.parametrize("language", Language)
def test_bots_know_common_words_and_never_say_slurs(language):
    few, many = common(language, 100), common(language, 20_000)
    assert len(few) == 100 and few < many
    assert sum(w in lexicon(language) for w in many) > 12_000
    assert unsaid(language) and all(w.isupper() for w in unsaid(language))


def test_the_board_turns_around_its_centre():
    turned = ["".join(col[::-1]) for col in zip(*SQUARES, strict=True)]
    assert turned == SQUARES and len(SQUARES) == SIZE
    # A pinwheel, not a mirror: its own layout.
    assert [row[::-1] for row in SQUARES] != SQUARES
    assert Counter("".join(SQUARES)) == {".": 132, "2": 16, "3": 8, "D": 9, "T": 4}
