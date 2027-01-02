"""A conga match at the table: chinchón's session with conga's match (`app/conga/`), its
bots and the ace of coins as joker. Rules cited as (K6.2) are in `docs/rulebook-conga.md`.
"""

import random

from app.chinchon.bots import ChinchonLevel
from app.chinchon.cards import Piece
from app.chinchon.game import Hand as ChinchonHand
from app.chinchon.game import Move
from app.conga.bots import choose
from app.conga.game import ACE_OF_COINS, Config, Hand, Match
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.chinchon.schemas import ChinchonCardIn, ChinchonView
from app.games.chinchon.session import ChinchonSession, to_card
from app.games.conga.schemas import CongaCreate
from app.games.platform import Seat


def config(body: CongaCreate) -> Config:
    return Config(len(body.seats), body.deck, body.limit, rejoin=body.rejoin)


def seats(body: CongaCreate) -> list[Seat]:
    """The table's seats from a create request: characters without repeats, names
    defaulted."""
    characters = assign_characters([s.character for s in body.seats])
    out = []
    for i, (s, character) in enumerate(zip(body.seats, characters, strict=True)):
        if s.kind == "bot":
            name = s.name.strip() or CHARACTER_NAMES[character]
            out.append(Seat("bot", name, character, s.level, marker=s.marker))
        else:
            out.append(Seat("human", s.name.strip() or f"Jugador {i + 1}", character))
    return out


class CongaSession(ChinchonSession):
    """A conga match at the table."""

    game = "conga"

    def _new_match(self) -> Match:
        return Match(self.config, self.rng)

    def _choose(
        self, hand: ChinchonHand, seat: int, level: ChinchonLevel, rng: random.Random
    ) -> Move:
        return choose(hand, seat, level, rng)

    def _piece(self, card: ChinchonCardIn) -> Piece:
        """The card in the deck a request names: the ace of coins is the joker in a deck
        without painted ones (K1.1)."""
        piece = to_card(card)
        return ACE_OF_COINS if piece == ACE_OF_COINS.face and self.config.deck != 50 else piece

    def _build_view(self, me: int | None, look: int | None, now: int) -> ChinchonView:
        view = super()._build_view(me, look, now)
        hand = self.match.hand
        if isinstance(hand, Hand) and me is not None and view.moves:
            if hand.opening:
                view.drawn = None  # the hand's eighth card was dealt, not drawn (K3.2)
            view.cut_blocked = hand.no_cut(me)
        return view
