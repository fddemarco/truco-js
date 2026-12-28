"""Fun facts about a partido, and each player's own numbers, for the end screen.

The session feeds a `PartidoLog` with every deal (the cards each seat got) and every event;
`facts()` and `summaries()` read it once the partido is over. Text only: the frontend words each
fact by its key.

`facts()`, the whole table's:

- mvp: of the team that won, who brought in the most points (`scorers`); the victory scene's too
- luckiest / unluckiest: best / worst average hand dealt (sum of truco ranks, Anexo A)
- strongest_hand: the best single hand dealt
- best_tanto: the highest tanto dealt (11.1)
- liar: most bluffs: a truco sung on a hand weaker than the partido's average, an envido sung
  with less than 24 of tanto, or a declared number that isn't the real tanto
- envido_king, rondas: most envidos / rondas won
- loudest: most cantos; prudent: most no quiero and mazo
- manos: how many manos were played (no seat)

`summaries()`, one per player, counts the same things for each of them (`PlayerSummary`), so a
fact's number is always the one in its player's summary.

It also has what only the achievements count (frontend/src/lib/truco/achievements.ts). The session
logs them as moves of their own kinds: `turno` (a mano redonda reached the seat's turn to play),
`farol_ganado` (a rival's no quiero to a retruco or vale cuatro sung on a bad hand), and the
`FEATS`.
"""

from collections import Counter
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field
from statistics import mean

from app.truco.cards import Card, Suit
from app.truco.envido import tanto
from app.truco.hand import Contest
from app.truco.rounds import round_winner
from app.truco.table import team_of

TRUCO_CANTOS = {"truco", "retruco", "vale_cuatro"}
ENVIDO_CANTOS = {"envido", "real_envido", "falta_envido"}
MAZO = {"me_voy_al_mazo", "nos_vamos_al_mazo", "tapar"}  # tapar leaves the mano too (8.1)
FOLDS = {"no_quiero"} | MAZO
WEAK_TANTO = 24  # an envido sung below this is a farol
BAD_CARD = 10  # a three's rank: a hand with nothing better has only faroles to raise with
# What hardly ever happens in a partido, logged by the session when it does.
FEATS = ("maestro_del_engano", "envido_perfecto", "duelo_de_anchos")
BEST_THREE = {Card(1, Suit.ESPADA), Card(1, Suit.BASTO), Card(7, Suit.ESPADA)}  # Anexo A


@dataclass(frozen=True)
class Fact:
    key: str
    seat: int | None = None
    value: float | None = None
    mano: int | None = None
    cards: tuple[Card, ...] = ()


@dataclass(frozen=True)
class DealtHand:
    """A hand a player was dealt: what it is worth (truco ranks or tanto) and in which mano."""

    value: int
    mano: int
    cards: tuple[Card, ...]


@dataclass(frozen=True)
class PlayerSummary:
    seat: int
    strength: float  # the average hand dealt (sum of truco ranks)
    best_hand: DealtHand
    best_tanto: DealtHand
    rondas: int  # won with this player's card
    envidos: int  # won with this player's tanto
    truco_cantos: int  # truco, retruco and vale cuatro sung
    envido_cantos: int
    bluffs: int  # as `liar`
    quieros: int
    no_quieros: int
    mazos: int
    good_bluffs: int  # raises to retruco or vale cuatro on a bad hand that got a no quiero
    senas: int
    sena_turns: int  # manos redondas that reached the player's turn to play
    sena_manos: int  # those of them with a seña of theirs
    feats: tuple[str, ...]  # `FEATS` and `mano_sonada`, once each
    points: int | None = None  # brought in (`scorers`); None: saved before they were counted


@dataclass
class PartidoLog:
    # mano number -> seat -> the three cards dealt
    dealt: dict[int, dict[int, list[Card]]] = field(default_factory=dict)
    # (mano number, seat, kind, number) for every move and announcement with a seat
    moves: list[tuple[int, int, str, int | None]] = field(default_factory=list)
    # (mano number, duelo) -> seat -> the points they brought in; a partido saved before has none
    scored: dict[tuple[int, int], Counter[int]] = field(default_factory=dict)

    def deal(self, mano: int, hands: dict[int, list[Card]]) -> None:
        self.dealt[mano] = {s: list(cards) for s, cards in hands.items()}

    def move(self, seat: int | None, kind: str, number: int | None = None) -> None:
        if seat is not None and self.dealt:
            self.moves.append((max(self.dealt), seat, kind, number))

    def score(self, contests: list[Contest]) -> None:
        """Who brought in the points of this mano (its duelos). Said again after every move, since
        a reclamo changes the points of what was already played."""
        if self.dealt and "scored" in vars(self):
            mano = max(self.dealt)
            self.scored |= {(mano, i): scorers(c) for i, c in enumerate(contests)}

    def points(self) -> Counter[int] | None:
        scored = vars(self).get("scored")
        return None if scored is None else sum(scored.values(), Counter[int]())

    def turn(self, seat: int) -> None:
        """A mano redonda reached `seat`'s turn to play: kept once a mano."""
        if self.dealt and (max(self.dealt), seat, "turno", None) not in self.moves:
            self.move(seat, "turno")


def strength(cards: list[Card]) -> int:
    return sum(c.rank for c in cards)


def scorers(contest: Contest) -> Counter[int]:
    """The points each player brought their team in a mano or a duelo:

    - the envido's and the flor's: whose tanto or flor won, or who sang it if it was refused
    - the truco's: who sang it if it was refused, or whoever won the team's last ronda
    - all of them, by a reclamo: who claimed

    A team's points that nobody in particular won (the rivals went to the mazo before a ronda)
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
    for ronda, won in reversed(list(zip(contest.rounds, contest.results, strict=False))):
        if won == team:
            top = round_winner(ronda, team_of, contest.rank_of)[1]
            return top if team_of(top) == team else None
    return None


def _count(log: PartidoLog, kinds: set[str]) -> Counter[int]:
    return Counter(seat for _, seat, kind, _ in log.moves if kind in kinds)


def _bluffs(log: PartidoLog) -> Counter[int]:
    average = mean(strength(c) for hands in log.dealt.values() for c in hands.values())
    bluffs: Counter[int] = Counter()
    for mano, seat, kind, number in log.moves:
        cards = log.dealt[mano].get(seat)
        if not cards:
            continue
        if (
            (kind in TRUCO_CANTOS and strength(cards) < average)
            or (kind in ENVIDO_CANTOS and tanto(cards) < WEAK_TANTO)
            or (kind == "declarar" and number is not None and number != tanto(cards))
        ):
            bluffs[seat] += 1
    return bluffs


def _best(hands: dict[int, list[Card]], worth: Callable[[list[Card]], int]) -> DealtHand:
    """The hand worth most of one player's (mano -> cards); the first of them on a tie."""
    mano = min(hands, key=lambda m: (-worth(hands[m]), m))
    return DealtHand(worth(hands[mano]), mano, tuple(hands[mano]))


def _most(counts: Counter[int], key: str) -> Fact | None:
    if not counts:
        return None
    # The highest count; ties go to the lowest seat, so the result is stable.
    seat, value = min(counts.items(), key=lambda kv: (-kv[1], kv[0]))
    return Fact(key, seat, value) if value > 0 else None


def facts(log: PartidoLog, winner: int | None = None) -> list[Fact]:
    if not log.dealt:
        return []
    out: list[Fact | None] = [Fact("manos", value=len(log.dealt))]

    hands = [(mano, seat, cards) for mano, d in log.dealt.items() for seat, cards in d.items()]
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

    mano, seat, cards = max(hands, key=lambda h: (strength(h[2]), -h[0], -h[1]))
    out.append(Fact("strongest_hand", seat, strength(cards), mano, tuple(cards)))
    mano, seat, cards = max(hands, key=lambda h: (tanto(h[2]), -h[0], -h[1]))
    out.append(Fact("best_tanto", seat, tanto(cards), mano, tuple(cards)))

    out.append(_most(_bluffs(log), "liar"))
    out.append(_most(_count(log, {"envido_resuelto"}), "envido_king"))
    out.append(_most(_count(log, {"ronda"}), "rondas"))
    out.append(_most(_count(log, TRUCO_CANTOS | ENVIDO_CANTOS), "loudest"))
    out.append(_most(_count(log, FOLDS), "prudent"))
    return [f for f in out if f is not None]


def _manos(log: PartidoLog, kind: str, seat: int) -> set[int]:
    return {mano for mano, s, k, _ in log.moves if s == seat and k == kind}


def _feats(log: PartidoLog, seat: int, hands: Iterable[list[Card]]) -> tuple[str, ...]:
    feats = [feat for feat in FEATS if _manos(log, feat, seat)]
    if any(set(cards) == BEST_THREE for cards in hands):
        feats.append("mano_sonada")
    return tuple(feats)


def furthest_behind(manos: Iterable[tuple[int, int]]) -> tuple[int, int]:
    """The most points each team was behind by, after any mano (each mano's points per team)."""
    lead = 0  # team 0's
    behind = [0, 0]
    for points in manos:
        lead += points[0] - points[1]
        behind = [max(behind[0], -lead), max(behind[1], lead)]
    return behind[0], behind[1]


def summaries(log: PartidoLog) -> list[PlayerSummary]:
    """Every player's own numbers, by seat."""
    if not log.dealt:
        return []
    hands: dict[int, dict[int, list[Card]]] = {}
    for mano, dealt in log.dealt.items():
        for seat, cards in dealt.items():
            hands.setdefault(seat, {})[mano] = cards
    rondas = _count(log, {"ronda"})
    envidos = _count(log, {"envido_resuelto"})
    truco_cantos = _count(log, TRUCO_CANTOS)
    envido_cantos = _count(log, ENVIDO_CANTOS)
    bluffs = _bluffs(log)
    quieros = _count(log, {"quiero"})
    no_quieros = _count(log, {"no_quiero"})
    mazos = _count(log, MAZO)
    good_bluffs = _count(log, {"farol_ganado"})
    senas = _count(log, {"sena"})
    turns = {seat: _manos(log, "turno", seat) for seat in hands}
    points = log.points()
    return [
        PlayerSummary(
            seat=seat,
            strength=round(mean(strength(c) for c in mine.values()), 1),
            best_hand=_best(mine, strength),
            best_tanto=_best(mine, tanto),
            rondas=rondas[seat],
            envidos=envidos[seat],
            truco_cantos=truco_cantos[seat],
            envido_cantos=envido_cantos[seat],
            bluffs=bluffs[seat],
            quieros=quieros[seat],
            no_quieros=no_quieros[seat],
            mazos=mazos[seat],
            good_bluffs=good_bluffs[seat],
            senas=senas[seat],
            sena_turns=len(turns[seat]),
            sena_manos=len(turns[seat] & _manos(log, "sena", seat)),
            feats=_feats(log, seat, mine.values()),
            points=None if points is None else points[seat],
        )
        for seat, mine in sorted(hands.items())
    ]
