"""Fun facts about a match, and each player's own numbers, for the end screen.

The session feeds a `MatchLog` with every deal (the cards each seat got) and every event;
`facts()` and `summaries()` read it once the match is over. Text only: the frontend words each
fact by its key.

`facts()`, the whole table's:

- mvp: of the team that won, who brought in the most points (`scorers`); the victory scene's too
- luckiest / unluckiest: best / worst average hand dealt (sum of truco ranks, Annex A)
- strongest_hand: the best single hand dealt
- best_tally: the highest tally dealt (11.1)
- liar: most bluffs: a truco sung on a hand weaker than the match's average, an envido sung
  with less than 24 of tally, or a declared number that isn't the real tally
- envido_king, rounds: most envidos / rounds won
- loudest: most calls; prudent: most no quiero and deck

`summaries()`, one per player, counts the same things for each of them (`PlayerSummary`), so a
fact's number is always the one in its player's summary.

It also has what only the achievements count (frontend/src/lib/truco/achievements.ts). The session
logs them as moves of their own kinds: `turn` (a full table hand reached the seat's turn to play),
`bluff_won` (a rival's no quiero to a retruco or vale cuatro sung on a bad hand), and the
`FEATS`.
"""

from collections import Counter
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field
from statistics import mean

from app.truco.cards import Card, Suit
from app.truco.envido import tally
from app.truco.hand import Contest
from app.truco.rounds import round_winner
from app.truco.table import team_of

TRUCO_CALLS = {"truco", "retruco", "vale_cuatro"}
ENVIDO_CALLS = {"envido", "real_envido", "falta_envido"}
DECK = {"fold", "team_fold", "cover"}  # cover leaves the hand too (8.1)
FOLDS = {"no_quiero"} | DECK
WEAK_TALLY = 24  # an envido sung below this is a bluff
BAD_CARD = 10  # a three's rank: a hand with nothing better has only bluffs to raise with
# What hardly ever happens in a match, logged by the session when it does.
FEATS = ("master_of_deceit", "perfect_envido", "duel_of_anchos")
BEST_THREE = {Card(1, Suit.SWORD), Card(1, Suit.CLUB), Card(7, Suit.SWORD)}  # Annex A


@dataclass(frozen=True)
class Fact:
    key: str
    seat: int | None = None
    value: float | None = None
    hand_no: int | None = None
    cards: tuple[Card, ...] = ()


@dataclass(frozen=True)
class DealtHand:
    """A hand a player was dealt: what it is worth (truco ranks or tally) and in which hand."""

    value: int
    hand_no: int
    cards: tuple[Card, ...]


@dataclass(frozen=True)
class PlayerSummary:
    seat: int
    strength: float  # the average hand dealt (sum of truco ranks)
    best_hand: DealtHand
    best_tally: DealtHand
    rounds: int  # won with this player's card
    envidos: int  # won with this player's tally
    truco_calls: int  # truco, retruco and vale cuatro sung
    envido_calls: int
    bluffs: int  # as `liar`
    quieros: int
    no_quieros: int
    decks: int
    good_bluffs: int  # raises to retruco or vale cuatro on a bad hand that got a no quiero
    signals: int
    signal_turns: int  # full table hands that reached the player's turn to play
    signal_hands: int  # those of them with a signal of theirs
    feats: tuple[str, ...]  # `FEATS` and `famous_hand`, once each
    points: int | None = None  # brought in (`scorers`); None: saved before they were counted


@dataclass
class MatchLog:
    # hand number -> seat -> the three cards dealt
    dealt: dict[int, dict[int, list[Card]]] = field(default_factory=dict)
    # (hand number, seat, kind, number) for every move and announcement with a seat
    moves: list[tuple[int, int, str, int | None]] = field(default_factory=list)
    # (hand number, duel) -> seat -> the points they brought in; a match saved before has none
    scored: dict[tuple[int, int], Counter[int]] = field(default_factory=dict)

    def deal(self, hand_no: int, hands: dict[int, list[Card]]) -> None:
        self.dealt[hand_no] = {s: list(cards) for s, cards in hands.items()}

    def move(self, seat: int | None, kind: str, number: int | None = None) -> None:
        if seat is not None and self.dealt:
            self.moves.append((max(self.dealt), seat, kind, number))

    def score(self, contests: list[Contest]) -> None:
        """Who brought in the points of this hand (its duels). Said again after every move, since
        a claim changes the points of what was already played."""
        if self.dealt and "scored" in vars(self):
            hand_no = max(self.dealt)
            self.scored |= {(hand_no, i): scorers(c) for i, c in enumerate(contests)}

    def points(self) -> Counter[int] | None:
        scored = vars(self).get("scored")
        return None if scored is None else sum(scored.values(), Counter[int]())

    def turn(self, seat: int) -> None:
        """A full table hand reached `seat`'s turn to play: kept once a hand."""
        if self.dealt and (max(self.dealt), seat, "turn", None) not in self.moves:
            self.move(seat, "turn")


def strength(cards: list[Card]) -> int:
    return sum(c.rank for c in cards)


def scorers(contest: Contest) -> Counter[int]:
    """The points each player brought their team in a hand or a duel:

    - the envido's and the flor's: whose tally or flor won, or who sang it if it was refused
    - the truco's: who sang it if it was refused, or whoever won the team's last round
    - all of them, by a claim: who claimed

    A team's points that nobody in particular won (the rivals folds before a round)
    are nobody's, unless the player is alone.
    """
    out: Counter[int] = Counter()

    def credit(team: int, seat: int | None, points: int) -> None:
        mates = [s for s in contest.seats if team_of(s) == team]
        if len(mates) == 1:
            seat = mates[0]
        if seat is not None and points > 0:
            out[seat] += points

    if contest.forfeited_to is not None:
        team = contest.forfeited_to
        claimed = [s for s, upheld in contest.claims if upheld and team_of(s) == team]
        credit(team, claimed[-1] if claimed else None, contest.points[team])
        return out
    left = list(contest.points)
    flores = contest.flor.results if contest.flor is not None else []
    for r in [*([contest.envido] if contest.envido is not None else []), *flores]:
        credit(r.team, r.winner_seat if r.winner_seat is not None else r.chanter, r.points)
        left[r.team] -= r.points
    if contest.winner is not None:
        credit(contest.winner, _truco_scorer(contest, contest.winner), left[contest.winner])
    return out


def _truco_scorer(contest: Contest, team: int) -> int | None:
    if contest.truco_taken_by is not None:
        return contest.truco_taken_by
    for round, won in reversed(list(zip(contest.rounds, contest.results, strict=False))):
        if won == team:
            top = round_winner(round, team_of)[1]
            return top if team_of(top) == team else None
    return None


def _count(log: MatchLog, kinds: set[str]) -> Counter[int]:
    return Counter(seat for _, seat, kind, _ in log.moves if kind in kinds)


def _bluffs(log: MatchLog) -> Counter[int]:
    average = mean(strength(c) for hands in log.dealt.values() for c in hands.values())
    bluffs: Counter[int] = Counter()
    for hand_no, seat, kind, number in log.moves:
        cards = log.dealt[hand_no].get(seat)
        if not cards:
            continue
        if (
            (kind in TRUCO_CALLS and strength(cards) < average)
            or (kind in ENVIDO_CALLS and tally(cards) < WEAK_TALLY)
            or (kind == "declare" and number is not None and number != tally(cards))
        ):
            bluffs[seat] += 1
    return bluffs


def _best(hands: dict[int, list[Card]], worth: Callable[[list[Card]], int]) -> DealtHand:
    """The hand worth most of one player's (hand -> cards); the first of them on a tie."""
    hand_no = min(hands, key=lambda m: (-worth(hands[m]), m))
    return DealtHand(worth(hands[hand_no]), hand_no, tuple(hands[hand_no]))


def _most(counts: Counter[int], key: str) -> Fact | None:
    if not counts:
        return None
    # The highest count; ties go to the lowest seat, so the result is stable.
    seat, value = min(counts.items(), key=lambda kv: (-kv[1], kv[0]))
    return Fact(key, seat, value) if value > 0 else None


def facts(log: MatchLog, winner: int | None = None) -> list[Fact]:
    if not log.dealt:
        return []
    out: list[Fact | None] = []

    hands = [
        (hand_no, seat, cards) for hand_no, d in log.dealt.items() for seat, cards in d.items()
    ]
    by_seat: dict[int, list[int]] = {}
    for _, seat, cards in hands:
        by_seat.setdefault(seat, []).append(strength(cards))
    averages = {seat: mean(v) for seat, v in by_seat.items()}
    points = log.points()
    if points is not None and winner is not None:
        out.append(_most(Counter({s: n for s, n in points.items() if team_of(s) == winner}), "mvp"))
    luckiest = min(averages, key=lambda s: (-averages[s], s))
    unluckiest = min(averages, key=lambda s: (averages[s], s))
    out.append(Fact("luckiest", luckiest, round(averages[luckiest], 1)))
    if unluckiest != luckiest:
        out.append(Fact("unluckiest", unluckiest, round(averages[unluckiest], 1)))

    hand_no, seat, cards = max(hands, key=lambda h: (strength(h[2]), -h[0], -h[1]))
    out.append(Fact("strongest_hand", seat, strength(cards), hand_no, tuple(cards)))
    hand_no, seat, cards = max(hands, key=lambda h: (tally(h[2]), -h[0], -h[1]))
    out.append(Fact("best_tally", seat, tally(cards), hand_no, tuple(cards)))

    out.append(_most(_bluffs(log), "liar"))
    out.append(_most(_count(log, {"envido_resolved"}), "envido_king"))
    out.append(_most(_count(log, {"round"}), "rounds"))
    out.append(_most(_count(log, TRUCO_CALLS | ENVIDO_CALLS), "loudest"))
    out.append(_most(_count(log, FOLDS), "prudent"))
    return [f for f in out if f is not None]


def _hands(log: MatchLog, kind: str, seat: int) -> set[int]:
    return {hand_no for hand_no, s, k, _ in log.moves if s == seat and k == kind}


def _feats(log: MatchLog, seat: int, hands: Iterable[list[Card]]) -> tuple[str, ...]:
    feats = [feat for feat in FEATS if _hands(log, feat, seat)]
    if any(set(cards) == BEST_THREE for cards in hands):
        feats.append("famous_hand")
    return tuple(feats)


def furthest_behind(hands: Iterable[tuple[int, int]]) -> tuple[int, int]:
    """The most points each team was behind by, after any hand (each hand's points per team)."""
    lead = 0  # team 0's
    behind = [0, 0]
    for points in hands:
        lead += points[0] - points[1]
        behind = [max(behind[0], -lead), max(behind[1], lead)]
    return behind[0], behind[1]


def summaries(log: MatchLog) -> list[PlayerSummary]:
    """Every player's own numbers, by seat."""
    if not log.dealt:
        return []
    hands: dict[int, dict[int, list[Card]]] = {}
    for hand_no, dealt in log.dealt.items():
        for seat, cards in dealt.items():
            hands.setdefault(seat, {})[hand_no] = cards
    rounds = _count(log, {"round"})
    envidos = _count(log, {"envido_resolved"})
    truco_calls = _count(log, TRUCO_CALLS)
    envido_calls = _count(log, ENVIDO_CALLS)
    bluffs = _bluffs(log)
    quieros = _count(log, {"quiero"})
    no_quieros = _count(log, {"no_quiero"})
    decks = _count(log, DECK)
    good_bluffs = _count(log, {"bluff_won"})
    signals = _count(log, {"signal"})
    turns = {seat: _hands(log, "turn", seat) for seat in hands}
    points = log.points()
    return [
        PlayerSummary(
            seat=seat,
            strength=round(mean(strength(c) for c in mine.values()), 1),
            best_hand=_best(mine, strength),
            best_tally=_best(mine, tally),
            rounds=rounds[seat],
            envidos=envidos[seat],
            truco_calls=truco_calls[seat],
            envido_calls=envido_calls[seat],
            bluffs=bluffs[seat],
            quieros=quieros[seat],
            no_quieros=no_quieros[seat],
            decks=decks[seat],
            good_bluffs=good_bluffs[seat],
            signals=signals[seat],
            signal_turns=len(turns[seat]),
            signal_hands=len(turns[seat] & _hands(log, "signal", seat)),
            feats=_feats(log, seat, mine.values()),
            points=None if points is None else points[seat],
        )
        for seat, mine in sorted(hands.items())
    ]
