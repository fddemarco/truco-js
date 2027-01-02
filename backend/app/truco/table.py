"""Seats, teams, numbering and turn order (3.4, 3.5, 5.2, 5.5, 15.4).

Seats are 0..5 and play moves to the right, which is seat + 1. A pica-pica match (one
against one, `GameConfig.format`) has seats 0 and 1 only: the helpers that go around the
table take the number of `players`. Teams alternate:
team 0 sits at even seats and team 1 at odd seats. Players with the same reserved number
face each other: team 0 number k sits at seat 2(k-1) and team 1 number k at the facing seat.

Two against two (the pairs formats, not in the rulebook) seats 0..3 the same way, two per
side: side 0 has 0-1 and side 1 has 2-3, so 0-3 and 1-2 face each other (rivals, and the
pica-pica pairs) and each partner sits diagonally across. The layout helpers take `players` too.

Physical layout: a rectangular table, three per side (1.2). Going around it, side 0 has seats
0-1-2 from left to right and side 1 continues with 3-4-5, so play moves around the table.
Directly across are 0-5, 1-4 and 2-3. The pica-pica rivals (`facing`, seat + 3) are across
for the #2s and diagonal for the #1s and #3s. A player sees the faces, and so the signals
(14.4, Annex C), of the three players on the other side only.
"""

import random

from app.truco.cards import shuffled_deck

SEATS = 6


def team_of(seat: int) -> int:
    return seat % 2


def other(team: int) -> int:
    return 1 - team


def right_of(seat: int, players: int = SEATS) -> int:
    return (seat + 1) % players


def left_of(seat: int, players: int = SEATS) -> int:
    return (seat - 1) % players


def facing(seat: int, players: int = SEATS) -> int:
    """The rival with the same reserved number (3.5), who is also the pica-pica rival (15.2).

    Two against two it is the rival across: seat + 2 is the partner.
    """
    return across(seat, players) if players == 4 else (seat + 3) % SEATS


def side(seat: int, players: int = SEATS) -> int:
    """Which side of the table the seat is on (0 or 1)."""
    return seat // (players // 2)


def across(seat: int, players: int = SEATS) -> int:
    """The seat directly across the table."""
    return players - 1 - seat


def seats_across(seat: int, players: int = SEATS) -> list[int]:
    """The seats on the other side, from the viewer's left to their right."""
    per_side = players // 2
    own = [per_side * side(seat, players) + i for i in range(per_side)]
    return [across(s, players) for s in own]


def number_of(seat: int, players: int = SEATS) -> int:
    """Reserved number 1-2-3 (1-2 two against two) of the player at `seat` (3.4)."""
    if players == 2:
        return 1
    return (seat if team_of(seat) == 0 else facing(seat, players)) // 2 + 1


def order_from(start: int, players: int = SEATS) -> list[int]:
    return [(start + i) % players for i in range(players)]


def opener_of(dealer: int, players: int = SEATS) -> int:
    """The player to the dealer's right leads (2, 5.5)."""
    return right_of(dealer, players)


def duel_order(opener: int, players: int = SEATS) -> list[tuple[int, int]]:
    """Pica-pica duels in play order, each as (duel hand, rival) (15.4).

    Around the table from the opener, each player not in a duel yet opens one with the rival of
    the same number.
    """
    pairs: list[tuple[int, int]] = []
    for seat in order_from(opener, players):
        if not any(seat in pair for pair in pairs):
            pairs.append((seat, facing(seat, players)))
    return pairs


def choose_first_dealer(rng: random.Random, players: int = SEATS) -> int:
    """Each player draws a card, the highest truco card deals; tied players redraw (5.2)."""
    contenders = list(range(players))
    while True:
        deck = shuffled_deck(rng)
        draws = {seat: deck[i].rank for i, seat in enumerate(contenders)}
        best = max(draws.values())
        contenders = [s for s in contenders if draws[s] == best]
        if len(contenders) == 1:
            return contenders[0]
