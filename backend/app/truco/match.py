"""A match a 30: deals, hand types, scoreboard, claims and sanctions.

Covers 1.3–1.5, 5.5–5.7, 11.7, 15.1, 15.6, 15.9 and 19.2.
The deal is automated, so the rulebook's physical incidents (dealing errors, cutting,
dropped, lost or extra cards) can't happen and are not modelled.
"""

import random
from dataclasses import dataclass, replace
from enum import StrEnum

from app.truco.cards import Card, shuffled_deck
from app.truco.config import Format, GameConfig
from app.truco.hand import Action, ActionKind, Contest, PicaPicaHand
from app.truco.scoring import PICA_PICA_FROM
from app.truco.signals import SignalEvent
from app.truco.table import choose_first_dealer, opener_of, order_from, other, right_of

WARNINGS_TO_LOSE = 2


class HandKind(StrEnum):
    FULL_TABLE = "full_table"
    PICA_PICA = "pica_pica"


class ResultKind(StrEnum):
    ON_POINTS = "on_points"
    PENALTY = "penalty"


class MatchError(RuntimeError):
    pass


@dataclass(frozen=True)
class MatchResult:
    kind: ResultKind
    winner: int
    score: tuple[int, int]

    @property
    def administrative(self) -> bool:
        return self.kind != ResultKind.ON_POINTS


@dataclass(frozen=True)
class HandRecord:
    kind: HandKind
    dealer: int
    points: tuple[int, int]


class Match:
    def __init__(
        self,
        first_dealer: int | None = None,
        rng: random.Random | None = None,
        config: GameConfig | None = None,
    ) -> None:
        self.config = config or GameConfig()
        self.rng = rng or random.Random()
        self.dealer = (
            choose_first_dealer(self.rng, self.players) if first_dealer is None else first_dealer
        )
        self.score = [0, 0]
        self.pica_pica_started = False
        self.hand: Contest | PicaPicaHand | None = None
        self.hand_kind: HandKind | None = None
        self.history: list[HandRecord] = []
        self.warnings = [0, 0]  # warnings disciplinary per team
        self.result: MatchResult | None = None
        # Interactive claims about the last hand stay open until the next deal (11.7, 15.9).
        self._claimable: PicaPicaHand | Contest | None = None
        self._last_hand: Contest | PicaPicaHand | None = None
        self._before_last: tuple[list[int], bool] = ([0, 0], False)

    @property
    def players(self) -> int:
        # A property, so games saved before formats existed still load (GameConfig's default).
        return self.config.players

    @property
    def finished(self) -> bool:
        return self.result is not None

    @property
    def last_hand(self) -> Contest | PicaPicaHand | None:
        """The last finished hand (its cards stay visible until the next deal)."""
        return self._last_hand

    def next_hand_kind(self) -> HandKind:
        """Pica-pica alternates with full table after a team reaches 5, until one reaches 25 (15.1).

        With another target, until one is as close to it as 25 is to 30 (scoring). The
        full table and pairs formats never play pica-pica, and a pica-pica match (one
        against one) plays every hand as its single duel.
        """
        if self.config.format == Format.PICA_PICA:
            return HandKind.PICA_PICA
        if (
            not self.config.mixed
            or not self.pica_pica_started
            or max(self.score) >= self.config.scoring.pica_pica_until
        ):
            return HandKind.FULL_TABLE
        last = self.history[-1].kind
        return HandKind.PICA_PICA if last == HandKind.FULL_TABLE else HandKind.FULL_TABLE

    def deal(self, cards: dict[int, list[Card]] | None = None) -> Contest | PicaPicaHand:
        """Start the next hand; this is the cut that closes the last claims.

        `cards` overrides the random deal (tests, replays).
        """
        if self.finished:
            raise MatchError("the match is over")
        if self.hand is not None:
            raise MatchError("a hand is in progress")
        if self._claimable is not None:
            self._claimable.close_claims()
            self._claimable = None
        return self._deal(cards)

    def actions_for(self, seat: int) -> list[Action]:
        if self.hand is not None:
            return self.hand.actions_for(seat)
        if self._claimable is not None:
            return self._claimed(seat).actions_for(seat)
        return []

    def _claimed(self, seat: int) -> Contest:
        """What `seat` can still claim about once the hand is over: in a pica-pica, its duel."""
        hand = self._claimable
        assert hand is not None
        if isinstance(hand, Contest):
            return hand
        return next((d for d in hand.duels if seat in d.seats), hand.current)

    def play(self, action: Action, seat: int | None = None) -> None:
        if self.hand is None:
            if action.kind == ActionKind.CLAIM and seat is not None:
                if action not in self.actions_for(seat):
                    raise MatchError("no claim open for this seat")
                self._claimed(seat).apply(action, seat)
                self._rescore_last_hand()
                return
            raise MatchError("no hand in progress")
        self.hand.apply(action, seat)
        if self.hand.finished:
            self._close_hand(self._hand_points())

    def signal(self, event: SignalEvent) -> None:
        """Interactive signals. A signal from outside the current duel is interference (15.6)."""
        if not self.config.interactive:
            raise MatchError("timed signals are only played in interactive mode")
        if not self.config.partners:
            raise MatchError("one against one, there is no partner to signal")
        if self.hand is None:
            raise MatchError("no hand in progress")
        if isinstance(self.hand, Contest):
            self.hand.record_signal(event)
            return
        offender = self.hand.record_signal(event)
        if self.hand.finished:
            self._close_hand(self._hand_points())
        if offender is not None and (self.result is None or not self.result.administrative):
            self.warn(offender)

    def warn(self, team: int) -> None:
        """Warning disciplinary; the 2.ª in the match loses it (19.2)."""
        self._check_open_for_sanctions()
        self.warnings[team] += 1
        if self.warnings[team] >= WARNINGS_TO_LOSE:
            self._end(ResultKind.PENALTY, other(team))

    # --- internals -------------------------------------------------------------------

    def _deal(self, cards: dict[int, list[Card]] | None) -> Contest | PicaPicaHand:
        opener = opener_of(self.dealer, self.players)
        order = order_from(opener, self.players)
        if cards is None:
            # One card at a time, starting to the dealer's right (5.5).
            deck = shuffled_deck(self.rng)
            cards = {s: [] for s in order}
            for _ in range(3):
                for s in order:
                    cards[s].append(deck.pop())
        self.hand_kind = self.next_hand_kind()
        scores = (self.score[0], self.score[1])
        if self.hand_kind == HandKind.PICA_PICA and self.players == 2:
            # One against one: the whole hand is one duel, scored like a hand (11.3).
            self.hand = Contest(
                order,
                cards,
                pica_pica=False,
                scores=scores,
                config=self.config,
                rng=self.rng,
            )
        elif self.hand_kind == HandKind.PICA_PICA:
            self.hand = PicaPicaHand(cards, opener, scores, self.config, self.rng)
        else:
            self.hand = Contest(
                order,
                cards,
                pica_pica=False,
                scores=scores,
                config=self.config,
                rng=self.rng,
            )
        return self.hand

    def _hand_points(self) -> tuple[int, int]:
        assert self.hand is not None
        return (self.hand.points[0], self.hand.points[1])

    def _close_hand(self, points: tuple[int, int]) -> None:
        assert self.hand_kind is not None and self.hand is not None
        self._before_last = (list(self.score), self.pica_pica_started)
        self._last_hand = self.hand
        if self.config.interactive:
            self._claimable = self.hand
        for t in (0, 1):
            self.score[t] = self.config.scoring.capped(self.score[t], points[t])
        self.history.append(HandRecord(self.hand_kind, self.dealer, points))
        self.hand = None
        self.dealer = right_of(self.dealer, self.players)  # 5.7
        if max(self.score) >= PICA_PICA_FROM:
            self.pica_pica_started = True
        for t in (0, 1):
            if self.score[t] >= self.config.scoring.target:
                self._end(ResultKind.ON_POINTS, t)

    def _rescore_last_hand(self) -> None:
        """A claim moved the points of the last hand: score it again (11.7, 11.10)."""
        assert self._last_hand is not None
        before, pica_pica_started = self._before_last
        points = (self._last_hand.points[0], self._last_hand.points[1])
        self.score = [self.config.scoring.capped(before[t], points[t]) for t in (0, 1)]
        self.history[-1] = replace(self.history[-1], points=points)
        self.pica_pica_started = pica_pica_started or max(self.score) >= PICA_PICA_FROM
        if self.result is not None and self.result.administrative:
            return
        self.result = None
        for t in (0, 1):
            if self.score[t] >= self.config.scoring.target:
                self._end(ResultKind.ON_POINTS, t)

    def _check_open_for_sanctions(self) -> None:
        # Conduct can still change a sporting result (16.8, 19.2).
        if self.result is not None and self.result.administrative:
            raise MatchError("the match already has an administrative result")

    def _end(self, kind: ResultKind, winner: int) -> None:
        self.result = MatchResult(kind, winner, (self.score[0], self.score[1]))
        if self.hand is not None:  # a warning cut it short: its cards stay in sight, unscored
            self._last_hand = self.hand
        self.hand = None
