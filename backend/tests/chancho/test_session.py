"""Chancho va at the table (`app/games/chancho/session.py`): seats, deals, passes, the race
on the session's clock, views and steps. Rules cited as (V4.2) are in
docs/reglamento-chancho-va.md."""

import random

import pytest

from app.chancho.bots import FOLLOW_MS, PLANT_MS, ChanchoLevel
from app.chancho.game import RACE_MS, Config
from app.games import platform
from app.games.chancho.schemas import ChanchoCardIn, ChanchoCreate, ChanchoPlay, ChanchoSeatSetup
from app.games.chancho.session import ChanchoSession, config, seats
from app.games.characters import Character
from app.games.platform import GameError, Seat

CHARACTERS = list(Character)


class Clock:
    def __init__(self) -> None:
        self.now = 1_000_000

    def __call__(self) -> int:
        return self.now


@pytest.fixture
def clock(monkeypatch) -> Clock:
    c = Clock()
    monkeypatch.setattr(platform, "now_ms", c)
    return c


def table(players=4, humans=1, seed=1, level=ChanchoLevel.NORMAL, **options) -> ChanchoSession:
    out = [
        Seat("human", f"H{i}", CHARACTERS[i])
        if i < humans
        else Seat("bot", f"B{i}", CHARACTERS[i], level)
        for i in range(players)
    ]
    return ChanchoSession(
        "v1", Config(players, **options), out, rng=random.Random(seed), speed="normal"
    )


def start(game: ChanchoSession) -> list[str]:
    tokens = [game.join(i) for i, s in enumerate(game.seats) if s.kind == "human"]
    assert game.deal_at is not None
    assert game.tick(game.deal_at)
    return tokens


def give_four(game: ChanchoSession, seat: int) -> int:
    """Swap cards between hands so `seat` holds all four of its first card's number."""
    rnd = game.partida.round
    assert rnd is not None
    number = rnd.hands[seat][0].number
    for other in rnd.seats:
        if other == seat:
            continue
        for i, c in enumerate(rnd.hands[other]):
            if c.number != number:
                continue
            mine = next(j for j, m in enumerate(rnd.hands[seat]) if m.number != number)
            rnd.hands[other][i], rnd.hands[seat][mine] = rnd.hands[seat][mine], c
    assert rnd.four_of(seat) == number
    rnd.choices = {}
    return number


def card_in(c) -> ChanchoCardIn:
    return ChanchoCardIn(number=c.number, suit=c.suit)


def test_seats_and_config_from_a_create_request():  # (V2.1)
    body = ChanchoCreate(
        seats=[ChanchoSeatSetup(kind="human", name="Ana")]
        + [ChanchoSeatSetup(kind="bot", level=ChanchoLevel.DIFICIL)] * 3,
        eliminacion=True,
    )
    s = seats(body)
    assert [x.kind for x in s] == ["human", "bot", "bot", "bot"] and s[0].name == "Ana"
    assert s[1].bot == ChanchoLevel.DIFICIL
    assert config(body) == Config(4, eliminacion=True)
    with pytest.raises(GameError):
        ChanchoSession("x", Config(4), s[:3])
    with pytest.raises(GameError):
        ChanchoSession("x", Config(3), [s[0], s[1], Seat("bot", "B", CHARACTERS[2], "nope")])


def test_the_deal_and_a_pass_once_everyone_chose(clock):  # (V3.1, V4.2)
    game = table(seed=3)
    (token,) = start(game)
    view = game.view(token)
    assert view.game == "chancho" and len(view.my_cards) == 4 and view.passing
    assert view.numbers == [1, 2, 3, 4] and view.word == "CHANCHO"
    # Bots chose at once; a bot holding four would wait, and still shows as chosen.
    assert all(s.chose for s in view.seats[1:]) and not view.seats[0].chose
    assert view.to_act == 0
    rnd = game.partida.round
    assert rnd is not None
    if any(rnd.four_of(s) is not None for s in rnd.seats):
        pytest.skip("this seed deals four of a kind")
    give = rnd.hands[0][0]
    after = game.play(token, ChanchoPlay(kind="pasar", card=card_in(give), since=view.step))
    assert after.passes == 1 and give not in rnd.hands[0]
    assert [e.kind for e in after.steps[0].events] == ["pase"]
    assert len(after.my_cards) == 4 and after.my_choice is None


def test_the_first_hand_down_starts_the_race_and_bots_follow(clock):  # (V5, V6.1, V6.2)
    game = table(seed=5)
    (token,) = start(game)
    give_four(game, 0)
    view = game.play(token, ChanchoPlay(kind="chancho"))
    assert view.race is not None and view.race.first == 0 and not view.passing
    assert view.deal_at == view.race.deadline  # clients ask when the race can end
    assert view.seats[0].planted and not view.seats[1].planted
    lo, hi = FOLLOW_MS[ChanchoLevel.NORMAL]
    clock.now += hi
    assert game.tick(clock.now)
    view = game.view(token)
    result = view.last_round
    assert result is not None and result.first == 0 and len(result.order) == 4
    assert [p.seat for p in result.order][0] == 0
    last = result.order[-1]
    assert result.letters == [last.seat] and lo <= last.ms <= hi
    assert view.seats[last.seat].letters == 1 and view.score[last.seat] == 1
    kinds = [e.kind for e in view.events]
    assert kinds.count("mano") == 3 and kinds[-1] == "letra"


def test_a_bot_with_four_puts_it_down_on_the_clock_and_a_quick_person_isnt_last(clock):
    game = table(seed=7)
    (token,) = start(game)
    give_four(game, 2)
    game._bots_choose(clock.now)  # the bot sees its four: it waits a moment
    assert 2 in game.pending
    view = game.view(token)
    assert view.race is None  # nothing shows before its moment
    clock.now += PLANT_MS[ChanchoLevel.NORMAL][1]
    game.tick(clock.now)
    view = game.view(token)
    race = view.race
    assert race is not None and race.first == 2
    # Seen at once on this table and followed 200 ms later, however late the request.
    clock.now = race.at + 250
    game.play(token, ChanchoPlay(kind="chancho", reaction_ms=200))
    assert game.partida.round is not None
    assert game.partida.round.planted[0] == race.at + 200
    clock.now = race.deadline
    game.tick(clock.now)
    result = game.view(token).last_round
    assert result is not None and 0 not in result.letters and result.first == 2


def test_who_doesnt_put_the_hand_down_in_time_gets_the_letter(clock):  # (V6.3)
    game = table(seed=11)
    (token,) = start(game)
    give_four(game, 1)
    game._bots_choose(clock.now)
    clock.now += PLANT_MS[ChanchoLevel.NORMAL][1]
    game.tick(clock.now)
    clock.now += RACE_MS
    game.tick(clock.now)
    view = game.view(token)
    assert view.last_round is not None and view.last_round.letters == [0]
    assert view.seats[0].letters == 1


def test_a_hand_down_without_four_is_a_letter_and_a_new_deal(clock):  # (V7)
    game = table(seed=13)
    (token,) = start(game)
    rnd = game.partida.round
    assert rnd is not None
    if rnd.four_of(0) is not None:
        pytest.skip("dealt four")
    view = game.play(token, ChanchoPlay(kind="chancho"))
    assert view.last_round is not None and view.last_round.falsa == 0
    assert view.seats[0].letters == 1 and view.can_deal
    assert any(e.kind == "falsa" for e in view.events)
    with pytest.raises(GameError):
        game.play(token, ChanchoPlay(kind="chancho"))  # the round is over
    assert game.tick(game.deal_at or 0)
    assert game.view(token).hand_number == 2


def test_bad_moves_are_refused(clock):
    game = table(seed=17)
    (token,) = start(game)
    with pytest.raises(GameError):
        game.play(token, ChanchoPlay(kind="pasar"))  # no card
    with pytest.raises(GameError):
        game.play(token, ChanchoPlay(kind="pasar", card=ChanchoCardIn(number=12, suit="oro")))
    with pytest.raises(GameError):
        game.play("nobody", ChanchoPlay(kind="chancho"))


def test_hints_say_which_card_to_pass_and_when_to_put_the_hand_down(clock):
    game = table(seed=19)
    game.assisted = True
    (token,) = start(game)
    view = game.view(token)
    rnd = game.partida.round
    assert rnd is not None and view.hint is not None
    if rnd.four_of(0) is None:
        assert view.hint.card is not None and not view.hint.chancho
    give_four(game, 0)
    assert game.view(token).hint.chancho  # type: ignore[union-attr]


def _play_out(game: ChanchoSession, clock: Clock, token: str) -> None:
    """The person follows the hints, a little slowly, until the partida is over."""
    for _ in range(20_000):
        if game.finished:
            return
        view = game.view(token)
        hint = view.hint
        clock.now += 400
        if view.can_deal or hint is None:
            game.tick(clock.now)
            continue
        try:
            if hint.chancho:
                game.play(token, ChanchoPlay(kind="chancho", reaction_ms=700))
            elif hint.card is not None and not view.seats[0].chose:
                game.play(token, ChanchoPlay(kind="pasar", card=card_in(hint.card)))
            else:
                game.tick(clock.now)
        except GameError:
            game.tick(clock.now)
    pytest.fail("the partida didn't end")


@pytest.mark.parametrize(
    ("players", "level", "eliminacion"),
    [
        (3, ChanchoLevel.FACIL, False),
        (5, ChanchoLevel.DIFICIL, False),
        (4, ChanchoLevel.NORMAL, True),
    ],
)
def test_a_partida_plays_to_the_end(clock, players, level, eliminacion):  # (V8)
    game = table(players, seed=players, level=level, eliminacion=eliminacion)
    game.assisted = True
    (token,) = start(game)
    _play_out(game, clock, token)
    p = game.partida
    view = game.view(token)
    assert view.finished and view.chanchos and max(p.letters) == 7
    assert view.events[-1].kind == "resultado"
    if eliminacion:
        assert view.winner is not None and sum(not o for o in p.out) == 1
    assert "letters" in game.describe()


def test_the_bots_hands_are_moments_of_the_table(clock):
    # A conditional poll is answered without loading the game only before `wake_at`: the
    # bots' hands, before the race's deadline, must wake it.
    game = table(seed=5)
    (token,) = start(game)
    give_four(game, 0)
    game.play(token, ChanchoPlay(kind="chancho"))
    assert game.pending and game.deal_at is not None
    assert game.wake_at() == min(game.pending.values()) < game.deal_at
