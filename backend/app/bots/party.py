"""Modo Fiesta for the server's bots: when to use a power (docs/party-mode.md §5).

One simple rule per power, from what the bot may know: its own cards as it sees them (a carta
trucha by its face), the table and the score. A power the rules here don't know is never used,
so a new modifier is safe for bots before it gets a rule: add one to `RULES`.
"""

import random
from collections.abc import Callable, Sequence

from app.bots.settings import BotSettings
from app.truco.cards import Card
from app.truco.envido import tanto
from app.truco.hand import Action, ActionKind, Contest

ACE = 8  # the rank of a common 1 (Anexo A): the comodín negro asks for one (half are anchos)
GOOD = 9  # a 2: a hand whose best card is below it is weak
MAGIC_TANTO = 3

Rule = Callable[[Contest, int, BotSettings, random.Random, list[Action]], Action | None]


def _weakest(contest: Contest, seat: int, options: Sequence[Action]) -> list[Action]:
    """The options that give away the bot's weakest card."""
    cards = contest.seen_hand(seat)
    if not cards:
        return []
    weakest = contest.real_card(seat, min(cards, key=contest.rank_of))
    return [a for a in options if a.card == weakest]


def _best(contest: Contest, seat: int) -> int:
    return max((contest.rank_of(c) for c in contest.seen_hand(seat)), default=0)


def _first_turn(contest: Contest, seat: int) -> bool:
    return not any(s == seat for ronda in contest.rounds for s, _ in ronda)


def _robo(contest, seat, s, rng, options):
    if _best(contest, seat) >= GOOD or not _first_turn(contest, seat):
        return None
    mine = _weakest(contest, seat, options)
    return rng.choice(mine) if mine else None


def _swap_weakest(contest, seat, s, rng, options):
    """Cambio: throw the weakest card if it is a low one."""
    mine = _weakest(contest, seat, options)
    if not mine or min(contest.rank_of(c) for c in contest.seen_hand(seat)) > 3:
        return None
    return mine[0]


def _comodin_negro(contest, seat, s, rng, options):
    mine = [a for a in _weakest(contest, seat, options) if a.number == 1]
    if not mine or min(contest.rank_of(c) for c in contest.seen_hand(seat)) >= ACE:
        return None
    return mine[0]


def _comodin_blanco(contest, seat, s, rng, options):
    """Turn the weakest card into the suit the bot holds most of (a tanto)."""
    cards: list[Card] = contest.seen_hand(seat)
    mine = _weakest(contest, seat, options)
    if not mine or contest.envido is not None or contest.results:
        return None
    suits = [c.suit for c in cards]
    wanted = max(set(suits), key=suits.count)
    return next((a for a in mine if a.suit == wanted), None)


def _barajar(contest, seat, s, rng, options):
    return rng.choice(options) if rng.random() < 0.3 else None


def _at_once(contest, seat, s, rng, options):
    return rng.choice(options)


def _mudo(contest, seat, s, rng, options):
    return rng.choice(options) if contest.seen_tanto(seat) < s.envido_accept_threshold else None


def _tanto_magico(contest, seat, s, rng, options):
    tanto = contest.seen_tanto(seat)
    return options[0] if tanto + MAGIC_TANTO >= s.envido_sing_threshold else None


def _truco_cargado(contest, seat, s, rng, options):
    return options[0] if _best(contest, seat) >= s.truco_sing_threshold else None


def _oculta(contest, seat, s, rng, options):
    """Hide the best card when leading the ronda: the rest play blind."""
    if contest.table_seen(seat):
        return None
    cards = contest.seen_hand(seat)
    best = contest.real_card(seat, max(cards, key=contest.rank_of))
    return next((a for a in options if a.card == best), None)


def _face(a: Action) -> Card:
    """The face a carta falsa power would show."""
    assert a.number is not None and a.suit is not None
    return Card(a.number, a.suit)


def _falsa(contest, seat, s, rng, options):
    """Débil: a face that lifts the tanto to a winning one, while the envido is open."""
    if contest.envido is not None or contest.results:
        return None
    hand = contest.dealt[seat]
    now = tanto(hand)

    def faked(a: Action) -> int:
        face = _face(a)
        return tanto([face if c == a.card else c for c in hand])

    best = max(options, key=faked)
    return best if faked(best) >= max(now + 5, s.envido_sing_threshold) else None


def _falsa_fuerte(contest, seat, s, rng, options):
    """Fuerte: the weakest card shows the strongest face left."""
    mine = _weakest(contest, seat, options)
    if not mine:
        return None
    return max(mine, key=lambda a: _face(a).rank)


def _pase(contest, seat, s, rng, options):
    mine = _weakest(contest, seat, options)
    return mine[0] if mine and _best(contest, seat) < GOOD else None


def _desafiar(contest, seat, s, rng, options):
    return rng.choice(options) if rng.random() < 0.2 else None


RULES: dict[str, Rule] = {
    "carta_oculta": _oculta,
    "carta_falsa": _falsa,
    "carta_falsa_fuerte": _falsa_fuerte,
    "pase_entre_socios": _pase,
    "desafiar": _desafiar,
    "robo": _robo,
    "cambio": _swap_weakest,
    "comodin_blanco": _comodin_blanco,
    "comodin_negro": _comodin_negro,
    "barajar_de_nuevo": _barajar,
    "espia": _at_once,
    "mudo": _mudo,
    "tanto_magico": _tanto_magico,
    "truco_cargado": _truco_cargado,
}


def choose_reaction(
    contest: Contest, seat: int, rng: random.Random, legal: Sequence[Action]
) -> Action:
    """Answer a reaction: shield and rewind whenever offered, give away the weakest card."""
    reaction = contest.party.reactions[0] if contest.party is not None else None
    power = reaction.power if reaction is not None else None
    if power in ("escudo", "rebobinar"):
        return next(a for a in legal if a.power == power)
    weakest = _weakest(contest, seat, legal)
    return weakest[0] if weakest else legal[0]


def choose_power(
    contest: Contest,
    seat: int,
    settings: BotSettings,
    rng: random.Random,
    legal: Sequence[Action],
) -> Action | None:
    """A power to use now, or None to play on."""
    by_power: dict[str, list[Action]] = {}
    for a in legal:
        if a.kind == ActionKind.PODER and a.power is not None:
            by_power.setdefault(a.power, []).append(a)
    for power, options in by_power.items():
        rule = RULES.get(power)
        choice = rule(contest, seat, settings, rng, options) if rule else None
        if choice is not None:
            return choice
    return None
