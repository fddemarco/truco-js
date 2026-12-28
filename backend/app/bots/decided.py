"""When the mano is decided, so that no server bot bets on one it has lost nor folds one it has won
(docs/adr/2026-12-28-bots-know-when-the-mano-is-decided.md). The browser's bots have the same in
`decided.ts`.

- Lost, by what everybody at the table can see. A bot whose own cards can't win may still bluff
  while its rivals can't know it.
- Won, and an envido won, by what the bot itself knows: its own cards and the ones played.

Not in Modo Fiesta, where a power can still turn a mano over (docs/party-mode.md).
"""

from collections.abc import Sequence

from app.truco.cards import Card, Suit, new_deck
from app.truco.hand import Contest
from app.truco.rounds import hand_winner
from app.truco.table import other, team_of

RONDAS = 3


def _closed(results: Sequence[int | None], team: int, ours: int, theirs: int) -> list[int | None]:
    """`results` with one more ronda, our best rank against theirs."""
    winner = team if ours > theirs else other(team) if theirs > ours else None
    return [*results, winner]


def _table(contest: Contest, team: int) -> int:
    """The best rank `team` has on the table this ronda, 0 if none."""
    return max((c.rank for s, c in contest.rounds[-1] if team_of(s) == team), default=0)


def _still_to_play(contest: Contest, team: int) -> bool:
    played = {s for s, _ in contest.rounds[-1]}
    return any(team_of(s) == team and s not in played for s in contest.active)


def _unseen_ranks(contest: Contest, known: Sequence[Card] = ()) -> list[int]:
    """The best ranks still to come out, strongest first: all but the cards played and `known`."""
    out = {c for ronda in contest.rounds for _, c in ronda} | set(known)
    return sorted((c.rank for c in new_deck() if c not in out), reverse=True)[:RONDAS]


def is_lost(contest: Contest, seat: int) -> bool:
    """Whether the whole table can tell that `seat`'s team has lost the mano: no card still to come
    out would take this ronda from the rivals, and with it goes the mano (7.6)."""
    team = team_of(seat)
    theirs = _table(contest, other(team))
    if contest.party is not None or contest.finished or not theirs:
        return False
    ours = _table(contest, team)
    if _still_to_play(contest, team):
        ours = max(ours, _unseen_ranks(contest)[0])
    results = _closed(contest.results, team, ours, theirs)
    return hand_winner(results, team_of(contest.mano)) == other(team)


def is_won(contest: Contest, seat: int) -> bool:
    """Whether some way to play `seat`'s cards wins the mano against anything the rivals may hold,
    with no help from its partners."""
    if contest.party is not None or contest.finished or seat not in contest.active:
        return False
    team = team_of(seat)
    mine = [c.rank for c in contest.hands[seat]]
    played = any(s == seat for s, _ in contest.rounds[-1])
    return _wins(
        contest.results,
        team,
        team_of(contest.mano),
        now=[] if played else mine,
        later=mine if played else [],
        ours=_table(contest, team),
        theirs=_table(contest, other(team)),
        rivals_left=_still_to_play(contest, other(team)),
        unseen=_unseen_ranks(contest, contest.hands[seat]),
    )


def _wins(
    results: Sequence[int | None],
    team: int,
    mano_team: int,
    *,
    now: list[int],
    later: list[int],
    ours: int,
    theirs: int,
    rivals_left: bool,
    unseen: list[int],
) -> bool:
    """`now` are my ranks for this ronda and `later` the ones that wait for the next; `ours` and
    `theirs`, each side's best on the table. Each of the `unseen` beats me in one ronda only."""

    def holds(card: int | None, rival: int | None) -> bool:
        """Whether playing my card `card` wins, when the rivals' best is `unseen[rival]` (None:
        what they have on the table)."""
        best = ours if card is None else max(ours, now[card])
        against = theirs if rival is None else max(theirs, unseen[rival])
        after = _closed(results, team, best, against)
        winner = hand_winner(after, mano_team)
        if winner is not None:
            return winner == team
        rest = [r for i, r in enumerate(now) if i != card] + later
        return bool(rest) and _wins(
            after,
            team,
            mano_team,
            now=rest,
            later=[],
            ours=0,
            theirs=0,
            rivals_left=True,
            unseen=[r for i, r in enumerate(unseen) if i != rival],
        )

    rivals = [*range(len(unseen)), None] if rivals_left else [None]
    return any(all(holds(card, r) for r in rivals) for card in (range(len(now)) if now else [None]))


def is_envido_won(contest: Contest, seat: int) -> bool:
    """Whether `seat`'s tanto beats any that an active rival could hold. A tie goes to whoever is
    closer to mano (11.6)."""
    if contest.party is not None or seat not in contest.active:
        return False
    team = team_of(seat)
    ours = set(contest.dealt[seat]) | {
        c for ronda in contest.rounds for s, c in ronda if team_of(s) == team
    }
    best = 0
    for suit in Suit:
        values = sorted(
            (c.envido_value for c in new_deck() if c.suit == suit and c not in ours), reverse=True
        )
        best = max(best, 20 + sum(values[:2]) if len(values) > 1 else max(values, default=0))
    mine = contest.seen_tanto(seat)
    rivals = [s for s in contest.seats if s in contest.active and team_of(s) != team]
    first = all(contest.seats.index(seat) < contest.seats.index(s) for s in rivals)
    return mine > best or (mine == best and first)


def refusing_ends_the_partido(contest: Contest, seat: int) -> bool:
    """Whether a no quiero to the truco sung hands the rivals the partido: then paying loses no
    more."""
    scoring = contest.config.scoring
    if contest.pica_pica and scoring.by_difference:
        return False  # only the whole pica-pica mano scores
    accepted = contest.truco_calls[: contest.truco_accepted]
    points = scoring.truco_no_quiero(contest.truco_calls, accepted)
    return contest.live_scores()[other(team_of(seat))] + points >= scoring.target
