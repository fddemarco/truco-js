"""Putting words on the board (P4) and what they are worth (P6)."""

import pytest

from app.wordboard.board import FULL_RACK, Placed, UnknownWords, WordboardError
from app.wordboard.tiles import TILES, Language
from tests.wordboard.help import board, small_lexicon, word

ES = TILES[Language.ES]
WORDS = small_lexicon(
    [
        "sol",
        "sola",
        "solar",
        "casa",
        "casas",
        "al",
        "la",
        "as",
        "sal",
        "cat",
        "ah",
        "ha",
        "rosadas",
        "no",
    ]
)
# SOL across the centre, for a word to touch.
SOL = [*[""] * 6, ".....SOL"]


def refused(b, placed, why):
    with pytest.raises(WordboardError, match=why):
        b.play(placed, ES, WORDS)


def test_the_first_word_crosses_the_centre_and_counts_double():
    """P3.2, P4.2."""
    refused(board(), word("SOL", 0, 0), "crosses the centre")
    play = board().play(word("SOL", 6, 5), ES, WORDS)
    assert [(w.text, w.points) for w in play.words] == [("SOL", 6)] and play.points == 6
    down = board().play(word("SOL", 4, 6, down=True), ES, WORDS)
    assert down.points == 6 and down.words[0].text == "SOL"


def test_tiles_go_in_one_line_without_gaps():
    """P4.1."""
    refused(board(), [Placed(6, 6, "A"), Placed(7, 7, "L")], "one line")
    refused(board(), [Placed(6, 6, "A"), Placed(6, 8, "L")], "gap")
    refused(board(), [], "at least one")
    refused(board(), [Placed(6, 6, "A"), Placed(6, 6, "L")], "one square")
    refused(board(), [Placed(6, 13, "A")], "outside")
    refused(board(), [Placed(6, 6, "A")], "two letters")
    refused(board(*SOL), word("AL", 6, 6), "taken")


def test_a_joker_is_a_letter_of_the_language():
    refused(board(), [Placed(6, 6, "?", True), Placed(6, 7, "L")], "not a letter")
    with pytest.raises(WordboardError, match="not a letter"):
        board().play(word("AÑ", 6, 6), TILES[Language.EN], WORDS)


def test_later_words_touch_the_ones_on_the_board():
    """P4.3."""
    refused(board(*SOL), word("CASA", 0, 0), "touch")
    # Extending a word counts it whole, without the squares already used (P6.2).
    play = board(*SOL).play(word("AR", 6, 8), ES, WORDS)
    assert [(w.text, w.points) for w in play.words] == [("SOLAR", 5)]


def test_the_words_made_across_count_too():
    """P4.4, P6.3: AS under SOL makes LA down too, and every word has to be in the dictionary."""
    b = board(*SOL)
    play = b.play([Placed(7, 7, "A"), Placed(7, 8, "S")], ES, WORDS)
    # AS along row 7 and LA down column 7; (7, 8) is a double letter: S is worth 2 in AS.
    assert [(w.text, w.points) for w in play.words] == [("AS", 3), ("LA", 2)]
    assert play.points == 5
    with pytest.raises(UnknownWords) as e:
        b.play([Placed(7, 6, "A"), Placed(7, 7, "H")], ES, WORDS)
    assert e.value.words == ["OA", "LH"]
    assert str(e.value) == "not in the dictionary: OA, LH"


def test_one_tile_can_make_a_word_each_way():
    b = board(*[""] * 5, ".......A", ".....SO")
    play = b.play([Placed(6, 7, "L")], ES, WORDS)
    assert {(w.text, w.points) for w in play.words} == {("SOL", 3), ("AL", 2)}
    # One tile under a word: the word it makes is the vertical one.
    under = board(*SOL).play([Placed(7, 7, "A")], ES, WORDS)
    assert [w.text for w in under.words] == ["LA"]


def test_a_joker_is_worth_nothing_and_shows_in_lower_case():
    """P6.1."""
    b = board()
    placed = word("sOL", 6, 5)
    assert b.play(placed, ES, WORDS).points == 4
    b.put(placed)
    assert b.lines()[6] == ".....sOL....."
    # It stays worth nothing in the words made later.
    assert b.play(word("A", 6, 8), ES, WORDS).points == 3


def test_special_squares_multiply_a_letter_or_the_word():
    """P6.2: letters first, then the words, each only under a tile just put down."""
    b = board(*[""] * 6, "...........NO")
    play = b.play(word("CASA", 4, 12, down=True)[:2], ES, small_lexicon(["cao", "no"]))
    # (4, 12) is a triple word: C and A, and the O that was there.
    assert play.points == (2 + 1 + 1) * 3


def test_seven_tiles_at_once_are_worth_40_more():
    """P6.4."""
    play = board().play(word("ROSADAS", 6, 3), ES, WORDS)
    assert play.full_rack and play.points == (1 + 1 + 1 + 1 + 2 + 1 + 1) * 2 + FULL_RACK
