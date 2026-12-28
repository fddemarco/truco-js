"""What an account has: a list of movements that only grows, and nothing else. The fósforos are
their sum, and the things are those that have one, so there is no second number to keep in step.

A movement is one of a `kind` and a `what`, and there is one of each at most: asking twice for the
same thing (a phone that lost the answer) changes nothing.

Every change starts with `lock`, which makes the requests of one account wait for each other: two
phones can't spend the same fósforos. What things cost and what is given is in `prices.json`,
written by the frontend's tests from its own lists (`make shop-prices`).
"""

import json
from collections.abc import Iterable
from pathlib import Path

from sqlmodel import Session, col, delete, select, update

from app.models import (
    Account,
    AccountMovement,
    AccountRead,
    AccountSession,
    Movement,
    utcnow,
)

_PRICES = json.loads(Path(__file__).with_name("prices.json").read_text(encoding="utf-8"))
WELCOME: int = _PRICES["welcome"]
# What each gift pays, once per account, and what each thing of the shop costs.
GIFTS: dict[str, int] = _PRICES["gifts"]
ITEMS: dict[str, int] = _PRICES["items"]

# A phone's fósforos are taken up to here, or up to what its gifts explain if that is more.
IMPORT_MAX = 5000


class CantPay(Exception):
    """Not enough fósforos, or another price than the player was shown."""


def lock(session: Session, account_id: str) -> bool:
    """Hold the account until this request's commit. False if there is no such account."""
    held = session.exec(
        update(Account).where(col(Account.id) == account_id).values(seen_at=utcnow())
    )
    return held.rowcount > 0


def _movements(session: Session, account_id: str) -> list[AccountMovement]:
    mine = select(AccountMovement).where(AccountMovement.account_id == account_id)
    return list(session.exec(mine).all())


def read(session: Session, account_id: str) -> AccountRead:
    session.flush()
    all_of_it = _movements(session, account_id)

    def whats(kind: Movement) -> list[str]:
        return sorted(m.what for m in all_of_it if m.kind == kind)

    return AccountRead(
        fosforos=sum(m.fosforos for m in all_of_it),
        items=whats(Movement.ITEM),
        gifts=whats(Movement.GIFT),
    )


def bring(
    session: Session, account_id: str, fosforos: int, items: Iterable[str], gifts: Iterable[str]
) -> bool:
    """Take what a phone had before it had an account: once per account, and False after that.
    It is only that phone's word, so the fósforos have a limit. Its gifts were paid there."""
    if _movements(session, account_id):
        return False
    things = {i for i in items if i in ITEMS}
    paid = {g for g in gifts if g in GIFTS}
    explained = WELCOME + sum(GIFTS[g] for g in paid) - sum(ITEMS[i] for i in things)
    taken = min(fosforos, max(IMPORT_MAX, explained))
    for kind, what, amount in [
        (Movement.IMPORT, "phone", taken),
        *((Movement.ITEM, i, 0) for i in things),
        *((Movement.GIFT, g, 0) for g in paid),
    ]:
        session.add(AccountMovement(account_id=account_id, kind=kind, what=what, fosforos=amount))
    return True


def give(session: Session, account_id: str, gifts: Iterable[str]) -> None:
    """Pay these gifts, those it hasn't been paid. One this server doesn't know is left for later:
    the app says them all each time."""
    paid = {m.what for m in _movements(session, account_id) if m.kind == Movement.GIFT}
    for gift in {g for g in gifts if g in GIFTS} - paid:
        session.add(
            AccountMovement(
                account_id=account_id, kind=Movement.GIFT, what=gift, fosforos=GIFTS[gift]
            )
        )


def spend(session: Session, account_id: str, kind: Movement, what: str, fosforos: int) -> None:
    """Pay `fosforos` for something, once. A thing of the shop's costs what it costs here. What
    only the phone knows (a wait, another username) costs what the phone says."""
    before = _movements(session, account_id)
    if any(m.kind == kind and m.what == what for m in before):
        return
    if kind == Movement.ITEM and ITEMS.get(what) != fosforos:
        raise CantPay("that isn't its price")
    if sum(m.fosforos for m in before) < fosforos:
        raise CantPay("not enough fósforos")
    session.add(AccountMovement(account_id=account_id, kind=kind, what=what, fosforos=-fosforos))


def erase(session: Session, account_id: str) -> None:
    """The account and everything it had."""
    for table in (AccountMovement, AccountSession):
        session.exec(delete(table).where(col(table.account_id) == account_id))
    session.exec(delete(Account).where(col(Account.id) == account_id))
