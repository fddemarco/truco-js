"""The word game at the table (`app/games/palabras/session.py`): seats, the deal, plays, what
each seat sees, hints and the steps. Rules cited as (P4.2) are in docs/reglamento-palabras.md."""

import pickle
import random

import pytest

from app.games import platform
from app.games.palabras.schemas import PalabrasCreate, PalabrasPlay, PalabrasSeatSetup, PlacedTile
from app.games.palabras.session import PalabrasSession, config, seats
from app.games.platform import GameError
from app.palabras.bots import PalabrasLevel
from tests.palabras.help import word

HUMAN = PalabrasSeatSetup(kind="human")
BOT = PalabrasSeatSetup(kind="bot", level=PalabrasLevel.FACIL)


def table(*setups, racks=(), first=0, bag=None, seed=1, **options):
    """A table with everyone seated and the tiles dealt: `racks` and who starts as given."""
    body = PalabrasCreate(seats=list(setups), **options)
    game = PalabrasSession(
        "g", config(body), seats(body), random.Random(seed), assisted=body.assisted
    )
    tokens = [game.join(i, f"P{i}") for i, s in enumerate(setups) if s.kind == "human"]
    p, deal = game.partida, game.partida.deal

    def rigged() -> None:
        deal()
        p.racks[: len(racks)] = [list(r) for r in racks]
        p.bag = list(bag) if bag is not None else p.bag
        p.to_act = first

    p.deal = rigged
    assert game.tick(platform.now_ms())
    del p.deal
    return game, tokens


def jugar(text, row, col, down=False, since=None):
    tiles = [
        PlacedTile(row=p.row, col=p.col, letter=p.letter, comodin=p.comodin)
        for p in word(text, row, col, down)
    ]
    return PalabrasPlay(kind="jugar", tiles=tiles, since=since)


def test_a_word_shows_on_everyones_board():
    game, (a, b) = table(HUMAN, HUMAN, racks=("sOLXXYY".upper(), "AAAAAAA"))
    view = game.play(a, jugar("SOL", 6, 5))
    assert view.rows[6] == ".....SOL....." and view.score == [6, 0] and view.to_act == 1
    assert view.last_play is not None and view.last_play.seat == 0
    assert [(w.word, w.points) for w in view.last_play.words] == [("SOL", 6)]
    assert [e.kind for e in view.events] == ["reparto", "jugar"]
    assert view.events[-1].words == ["SOL"] and view.events[-1].points == [6]
    other = game.view(b)
    assert other.rows == view.rows and other.my_rack == list("AAAAAAA")


def test_nobody_sees_the_others_tiles():
    game, (a, _) = table(HUMAN, HUMAN, racks=("SOLXXYY", "ÑÑÑÑÑÑÑ"))
    game.play(a, PalabrasPlay(kind="pasar"))
    for token in (a, None):
        shown = game.view(token, since=-1).model_dump_json()
        assert '"Ñ"' not in shown
    assert game.view().my_rack == [] and [s.tiles for s in game.view().seats] == [7, 7]


def test_a_refused_word_keeps_the_turn():
    """P5.1."""
    game, (a, b) = table(HUMAN, HUMAN, racks=("SOLXXYY", "AAAAAAA"))
    before = game.version
    with pytest.raises(GameError, match="not in the dictionary: SXL"):
        game.play(a, jugar("SXL", 6, 5))
    with pytest.raises(GameError, match="not your turn"):
        game.play(b, PalabrasPlay(kind="pasar"))
    assert game.version == before and game.view(a).to_act == 0


def test_changing_tiles_tells_only_how_many():
    game, (a, b) = table(HUMAN, HUMAN, racks=("SOLXXYY", "AAAAAAA"), bag="EEEE")
    view = game.play(a, PalabrasPlay(kind="cambiar", letters=["x", "X"]))
    assert view.my_rack.count("E") == 2 and "X" not in view.my_rack
    event = game.view(b).events[-1]
    assert (event.kind, event.seat, event.number, event.words) == ("cambiar", 0, 2, None)


def test_bots_play_until_a_person_is_next():
    game, (a,) = table(BOT, HUMAN, BOT, first=2)
    view = game.view(a)
    assert view.to_act == 1 and view.turn == 2
    # Arriving: the deal and the plays the viewer missed, from the table before them.
    assert [s.seat for s in view.steps] == [None, 2, 0]
    assert view.base is not None and view.base.turn == 0
    after = game.play(a, PalabrasPlay(kind="pasar", since=view.step))
    assert [s.seat for s in after.steps] == [1, 2, 0]
    assert game.view(a, since=after.step).steps == []


def test_a_bot_that_fails_passes(monkeypatch):
    def broken(*_):
        raise RuntimeError("no idea")

    monkeypatch.setattr("app.games.palabras.session.choose", broken)
    game, (a,) = table(HUMAN, BOT)
    assert game.play(a, PalabrasPlay(kind="pasar")).events[-1].kind == "pasar"


@pytest.mark.parametrize("lengua", ["es", "en"])
def test_hints_can_be_played(lengua):
    game, (a, b) = table(HUMAN, HUMAN, lengua=lengua, assisted=True)
    for turn in range(6):
        token, other = (a, b) if turn % 2 == 0 else (b, a)
        assert game.view(other).hint is None and game.view().hint is None
        hint = game.view(token).hint
        assert hint is not None and game.view(token).hint == hint
        if hint.word is None:
            game.play(token, PalabrasPlay(kind="cambiar", letters=hint.change))
            continue
        view = game.play(token, PalabrasPlay(kind="jugar", tiles=hint.tiles))
        assert view.last_play is not None and view.last_play.points == hint.points
        assert view.last_play.words[0].word == hint.word


def test_the_end_shows_the_tiles_left():
    """P7."""
    game, (a, b) = table(HUMAN, HUMAN, racks=("SOL", "XA"), bag="")
    view = game.play(a, jugar("SOL", 6, 5))
    assert view.finished and view.winners == [0] and view.to_act is None
    assert view.score == [15, -9]
    assert [(s.left, s.adjustment) for s in view.seats] == [([], 9), (["X", "A"], -9)]
    assert [e.kind for e in view.events[-2:]] == ["fin", "resultado"]
    with pytest.raises(GameError, match="over"):
        game.play(b, PalabrasPlay(kind="pasar"))


def test_only_the_last_rounds_are_kept():
    game, tokens = table(HUMAN, HUMAN)
    for turn in range(3):
        game.play(tokens[turn % 2], PalabrasPlay(kind="pasar"))
    assert game.next_step == 5
    assert game.deal_step == 1 and game.previous_deal_step == 0


def test_a_stored_partida_is_small_and_goes_on():
    """It keeps the language, not the dictionary."""
    game, (a,) = table(HUMAN, BOT, assisted=True)
    data = pickle.dumps(game)
    assert len(data) < 20_000
    again = pickle.loads(data)  # noqa: S301 (our own)
    assert again.view(a).my_rack == game.view(a).my_rack
    assert "holds" in again.describe() and "in es" in again.describe()
    again.play(a, PalabrasPlay(kind="pasar"))


def test_bad_tables_are_refused():
    body = PalabrasCreate(seats=[HUMAN, HUMAN])
    with pytest.raises(GameError, match="seats"):
        PalabrasSession("g", config(body), seats(body)[:1])
    odd = seats(PalabrasCreate(seats=[HUMAN, BOT]))
    odd[1].bot = "facil?"
    with pytest.raises(GameError, match="level"):
        PalabrasSession("g", config(body), odd)
