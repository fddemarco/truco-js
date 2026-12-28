"""A player's account: signing in with Google, the fósforos and things it has, and deleting it.

Playing never needs one. The app keeps a copy of what `AccountRead` says and shows that; it only
asks to spend, or says what was won, and this server does the sums (app/accounts/ledger.py).

An unknown token answers 401 here, not 403 as at the tables: the app signs the player out on it,
and a 403 can also come from the firewall in front of the API."""

import hashlib
import secrets
from datetime import timedelta
from html import escape
from pathlib import Path
from typing import Annotated, Literal

import structlog
from fastapi import APIRouter, Depends, Header, HTTPException, Response
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.accounts import google, ledger
from app.db import get_session
from app.models import Account, AccountRead, AccountSession, Movement, utcnow
from app.ratelimit import rate_limited

router = APIRouter(prefix="/account", tags=["account"])
log = structlog.get_logger("app")

# A device stays signed in this long after it was last used; it is renewed once a month at most.
SESSION = timedelta(days=365)
RENEW = timedelta(days=30)

DELETION_PAGE = Path(google.__file__).with_name("deletion.html")

Id = Annotated[str, Field(min_length=1, max_length=80)]


class FromGoogle(BaseModel):
    id_token: str = Field(max_length=4096)


class PhonePurse(BaseModel):
    """What the phone had before the account."""

    fosforos: int = Field(ge=0, le=2**31 - 1)
    items: list[Id] = Field(max_length=1000)
    gifts: list[Id] = Field(max_length=1000)


class SignIn(FromGoogle):
    phone: PhonePurse


class SignedInRead(BaseModel):
    token: str
    account: AccountRead
    # Whether the account took what the phone had: only the first time anyone signs in to it.
    imported: bool


class Gifts(BaseModel):
    gifts: list[Id] = Field(max_length=1000)


class Spend(BaseModel):
    kind: Literal["item", "wait", "rename"]
    # The thing's id or, for what isn't kept, one the app makes up for this payment.
    what: Id
    # What the player was shown.
    fosforos: int = Field(gt=0, le=2**31 - 1)


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _google(id_token: str) -> str:
    try:
        return google.player_of(id_token)
    except google.NotSetUp as e:
        raise HTTPException(503, "there are no accounts here yet") from e
    except google.Unreachable as e:
        log.warning("account.google_unreachable")
        raise HTTPException(503, "Google doesn't answer, try again later") from e
    except google.NotGoogles as e:
        log.warning("account.token_refused", reason=str(e))
        raise HTTPException(401, "Google's sign-in isn't valid") from e


def _held(session: Session, sub: str) -> str | None:
    """The account of this Google id, locked. None if there is none."""
    account_id = session.exec(select(Account.id).where(Account.google_sub == sub)).first()
    return account_id if account_id and ledger.lock(session, account_id) else None


def _open(session: Session, sub: str) -> str:
    """The same, made if there is none."""
    for _ in range(3):
        if account_id := _held(session, sub):
            return account_id
        account = Account(google_sub=sub)
        session.add(account)
        try:
            session.flush()
        except IntegrityError:
            session.rollback()  # made by another request at the same time
            continue
        log.info("account.created")
        return account.id
    raise HTTPException(503, "try again")


def _signed_in(
    x_account_token: Annotated[str, Header()], session: Session = Depends(get_session)
) -> str:
    """The id of the account whose token this is, locked until the route commits."""
    device = session.get(AccountSession, _hash(x_account_token))
    now = utcnow()
    if device is None or device.expires_at < now or not ledger.lock(session, device.account_id):
        raise HTTPException(401, "not signed in")
    if device.expires_at < now + SESSION - RENEW:
        device.expires_at = now + SESSION
        session.add(device)
    return device.account_id


SignedIn = Annotated[str, Depends(_signed_in)]


def _answer(session: Session, account_id: str) -> AccountRead:
    answer = ledger.read(session, account_id)
    session.commit()
    return answer


@router.post("/sign-in", dependencies=[rate_limited("accounts")], summary="Sign in with Google")
def sign_in(body: SignIn, session: Session = Depends(get_session)) -> SignedInRead:
    """`id_token` is the one Google gave the player's device for this app. The first time, it makes
    the account and brings in what the phone had (`imported`), up to a limit; an account that
    already exists stays as it is. Keep `token`: it is given only here. 401: the ID token isn't
    good. 503: this server has no accounts, or Google can't be asked."""
    account_id = _open(session, _google(body.id_token))
    phone = body.phone
    imported = ledger.bring(session, account_id, phone.fosforos, phone.items, phone.gifts)
    token = secrets.token_urlsafe(32)
    session.add(
        AccountSession(
            token_hash=_hash(token), account_id=account_id, expires_at=utcnow() + SESSION
        )
    )
    account = _answer(session, account_id)
    log.info("account.signed_in", imported=imported)
    return SignedInRead(token=token, account=account, imported=imported)


@router.post("/gifts", summary="Say what was won, and read the account")
def give(body: Gifts, account_id: SignedIn, session: Session = Depends(get_session)) -> AccountRead:
    """Every gift the phone knows the player has won, all of them each time: those not paid yet are
    paid, by this server's prices. An empty list just reads the account."""
    ledger.give(session, account_id, body.gifts)
    return _answer(session, account_id)


@router.post("/spend", summary="Pay with fósforos")
def spend(
    body: Spend, account_id: SignedIn, session: Session = Depends(get_session)
) -> AccountRead:
    """Asking again with the same `kind` and `what` doesn't pay twice. 409: there aren't enough, or
    the thing has another price here."""
    try:
        ledger.spend(session, account_id, Movement(body.kind), body.what, body.fosforos)
    except ledger.CantPay as e:
        raise HTTPException(409, str(e)) from e
    return _answer(session, account_id)


@router.post("/sign-out", status_code=204, summary="Sign out on this device")
def sign_out(
    x_account_token: Annotated[str, Header()], session: Session = Depends(get_session)
) -> Response:
    """Its token stops working. One that already didn't is fine too."""
    if device := session.get(AccountSession, _hash(x_account_token)):
        session.delete(device)
        session.commit()
    return Response(status_code=204)


@router.delete("", status_code=204, summary="Delete the account")
def erase(account_id: SignedIn, session: Session = Depends(get_session)) -> Response:
    """The account and all it had, on every device, for good."""
    ledger.erase(session, account_id)
    session.commit()
    log.info("account.deleted", from_="app")
    return Response(status_code=204)


@router.get(
    "/deletion", response_class=HTMLResponse, summary="The web page to delete an account from"
)
def deletion_page() -> HTMLResponse:
    """For whoever no longer has the app: Google Play asks for its address."""
    try:
        client_id = google.client_id()
    except google.NotSetUp as e:
        raise HTTPException(503, "there are no accounts here yet") from e
    page = DELETION_PAGE.read_text(encoding="utf-8")
    return HTMLResponse(page.replace("GOOGLE_CLIENT_ID", escape(client_id)))


@router.post(
    "/deletion",
    status_code=204,
    dependencies=[rate_limited("accounts")],
    summary="Delete the account of a Google sign-in",
)
def erase_from_web(body: FromGoogle, session: Session = Depends(get_session)) -> Response:
    """What that page calls: signing in with Google is enough, without the app. 404: that Google
    account has no account here."""
    account_id = _held(session, _google(body.id_token))
    if account_id is None:
        raise HTTPException(404, "that Google account has no account here")
    ledger.erase(session, account_id)
    session.commit()
    log.info("account.deleted", from_="web")
    return Response(status_code=204)
