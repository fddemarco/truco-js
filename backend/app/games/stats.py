"""Fun facts about a partido, and each player's own numbers, for the end screen.

The session feeds a `PartidoLog` with every deal (the cards each seat got) and every event;
`facts()` and `summaries()` read it once the partido is over. Text only: the frontend words each
fact by its key.

`facts()`, the whole table's:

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
"""

from collections import Counter
from collections.abc import Callable
from dataclasses import dataclass, field
from statistics import mean

from app.truco.cards import Card
from app.truco.envido import tanto

TRUCO_CANTOS = {"truco", "retruco", "vale_cuatro"}
ENVIDO_CANTOS = {"envido", "real_envido", "falta_envido"}
MAZO = {"me_voy_al_mazo", "nos_vamos_al_mazo"}
FOLDS = {"no_quiero"} | MAZO
WEAK_TANTO = 24  # an envido sung below this is a farol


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


@dataclass
class PartidoLog:
    # mano number -> seat -> the three cards dealt
    dealt: dict[int, dict[int, list[Card]]] = field(default_factory=dict)
    # (mano number, seat, kind, number) for every move and announcement with a seat
    moves: list[tuple[int, int, str, int | None]] = field(default_factory=list)

    def deal(self, mano: int, hands: dict[int, list[Card]]) -> None:
        self.dealt[mano] = {s: list(cards) for s, cards in hands.items()}

    def move(self, seat: int | None, kind: str, number: int | None = None) -> None:
        if seat is not None and self.dealt:
            self.moves.append((max(self.dealt), seat, kind, number))


def strength(cards: list[Card]) -> int:
    return sum(c.rank for c in cards)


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


def facts(log: PartidoLog) -> list[Fact]:
    if not log.dealt:
        return []
    out: list[Fact | None] = [Fact("manos", value=len(log.dealt))]

    hands = [(mano, seat, cards) for mano, d in log.dealt.items() for seat, cards in d.items()]
    by_seat: dict[int, list[int]] = {}
    for _, seat, cards in hands:
        by_seat.setdefault(seat, []).append(strength(cards))
    averages = {seat: mean(v) for seat, v in by_seat.items()}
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
        )
        for seat, mine in sorted(hands.items())
    ]
