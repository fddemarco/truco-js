"""A conga partida at the table: chinchón's session with conga's partida (`app/conga/`), its
bots and the as de oros as comodín. Rules cited as (K6.2) are in `docs/reglamento-conga.md`.
"""

import random

from app.chinchon.bots import ChinchonLevel
from app.chinchon.cards import Piece
from app.chinchon.game import Hand as ChinchonHand
from app.chinchon.game import Move
from app.conga.bots import choose
from app.conga.game import AS_DE_OROS, Config, Hand, Partida
from app.games.characters import CHARACTER_NAMES, assign_characters
from app.games.chinchon.schemas import ChinchonCardIn, ChinchonView
from app.games.chinchon.session import ChinchonSession, to_card
from app.games.conga.schemas import CongaCreate
from app.games.platform import Seat
from app.games.table_schemas import GameKind
from app.party.core import PartySetup


def config(body: CongaCreate) -> Config:
    return Config(len(body.seats), body.deck, body.limit, reenganche=body.reenganche)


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
    """A conga partida at the table."""

    game = GameKind.CONGA

    def _new_partida(self, party: PartySetup | None) -> Partida:
        return Partida(self.config, self.rng)

    def _choose(
        self, hand: ChinchonHand, seat: int, level: ChinchonLevel, rng: random.Random
    ) -> Move:
        return choose(hand, seat, level, rng)

    def _piece(self, card: ChinchonCardIn) -> Piece:
        """The card in the deck a request names: the as de oros is the comodín in a deck
        without painted ones (K1.1)."""
        piece = to_card(card)
        return AS_DE_OROS if piece == AS_DE_OROS.face and self.config.deck != 50 else piece

    def _build_view(self, me: int | None, look: int | None, now: int) -> ChinchonView:
        view = super()._build_view(me, look, now)
        hand = self.partida.hand
        if isinstance(hand, Hand) and me is not None and view.moves:
            if hand.opening:
                view.drawn = None  # the mano's eighth card was dealt, not drawn (K3.2)
            view.cut_blocked = hand.no_cut(me)
        return view
