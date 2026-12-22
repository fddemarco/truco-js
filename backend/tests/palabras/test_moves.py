"""The search for plays finds every one, each legal and worth what the board says."""

import random
from itertools import product

import pytest

from app.palabras.board import SIZE, Board, PalabrasError, Placed
from app.palabras.lexicon import lexicon
from app.palabras.moves import plays
from app.palabras.tiles import COMODIN, TILES, Lengua, draw
from tests.palabras.help import small_lexicon


def by_hand(board, rack, words, lexicon, tiles):
    """Every play of `rack`, by trying every word on every square."""
    out = {}
    for text, row, col, down in product(words, range(SIZE), range(SIZE), (False, True)):
        placed, left = [], list(rack)
        for i, letter in enumerate(text):
            r, c = row + i * down, col + i * (not down)
            if r >= SIZE or c >= SIZE:
                break
            there = board.at(r, c)
            if there != ".":
                if there.upper() != letter:
                    break
                continue
            tile = letter if letter in left else COMODIN
            if tile not in left:
                break
            left.remove(tile)
            placed.append(Placed(r, c, letter, tile == COMODIN))
        else:
            if placed:
                try:
                    play = board.play(placed, tiles, lexicon)
                except PalabrasError:
                    continue
                if text in [w.text for w in play.words]:
                    out[tuple(sorted((p.row, p.col, p.letter) for p in placed))] = play.points
    return out


def sample(lengua, seed):
    """A few hundred short words of the real dictionary."""
    words = lexicon(lengua)
    rng = random.Random(seed)
    out = set()
    while len(out) < 250:
        at, text = 1, ""
        while at and len(text) < 7:
            letter, at, is_end = rng.choice(words.node(at))
            text += "ABCDEFGHIJKLMNOPQRSTUVWXYZÑ"[letter]
            if is_end and rng.random() < 0.5:
                out.add(text)
                break
    return sorted(out)


@pytest.mark.parametrize(("lengua", "seed"), [(Lengua.ES, 1), (Lengua.ES, 2), (Lengua.EN, 3)])
def test_the_search_finds_every_play(lengua, seed):
    words = sample(lengua, seed)
    small, tiles = small_lexicon(words), TILES[lengua]
    rng = random.Random(seed)
    board, bag = Board(), tiles.bag()
    for turn in range(8):
        rack = draw(bag, 7, rng)
        if turn == 3 and COMODIN not in rack:
            rack[0] = COMODIN
        if rack.count(COMODIN) == 2:
            rack.remove(COMODIN)  # the search uses one at a time
        found = plays(board, rack, small, tiles)
        spots = {tuple(sorted((p.row, p.col, p.letter) for p in f.placed)): f for f in found}
        assert len(spots) == len(found)  # none twice
        expected = by_hand(board, rack, words, small, tiles)
        if COMODIN not in rack:
            assert {k: f.points for k, f in spots.items()} == expected
        else:
            assert spots.keys() == expected.keys()
            assert all(spots[k].points <= points + 40 for k, points in expected.items())
        if found:
            board.put(max(found, key=lambda f: (f.points, f.word)).placed)


@pytest.mark.parametrize("lengua", Lengua)
def test_what_it_finds_is_legal_and_worth_what_it_says(lengua):
    words, tiles, rng = lexicon(lengua), TILES[lengua], random.Random(7)
    board, bag = Board(), tiles.bag()
    for _ in range(10):
        rack = draw(bag, 7, rng)
        found = plays(board, rack, words, tiles)
        for f in rng.sample(found, min(80, len(found))):
            play = board.play(f.placed, tiles, words)
            assert play.points == f.points
            assert sorted(w.text for w in play.words) == sorted((f.word, *f.crosses))
        if found:
            board.put(max(found, key=lambda f: (f.points, f.word)).placed)


def test_two_comodines_are_played_one_at_a_time():
    words, tiles = lexicon(Lengua.ES), TILES[Lengua.ES]
    found = plays(Board(), ["?", "?", "S", "L"], words, tiles)
    assert found and all(sum(p.comodin for p in f.placed) <= 1 for f in found)
    assert plays(Board(), [], words, tiles) == []
