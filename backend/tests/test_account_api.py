"""Accounts (`/api/account`): signing in with a Google ID token, the list of movements that is the
balance, and deleting it all. The tokens are signed here, with a key the tests put in Google's
place."""

import time
from datetime import timedelta
from threading import Barrier, Thread

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from sqlmodel import Session, col, func, select, update

from app.accounts import google, ledger
from app.config import get_settings
from app.db import get_engine
from app.models import Account, AccountMovement, AccountSession, utcnow
from app.routers.account import RENEW, SESSION

CLIENT = "ignitro.apps.googleusercontent.com"
KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
OTHER_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
GIFT, PRIZE = next(iter(ledger.GIFTS.items()))
ITEM, PRICE = min(ledger.ITEMS.items(), key=lambda item: item[1])


class GooglesKeys:
    """Google's published key, whatever the token says."""

    def get_signing_key_from_jwt(self, token: str):
        jwt.get_unverified_header(token)
        return KEY.public_key()


@pytest.fixture(autouse=True)
def with_google(data_dir, monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", CLIENT)
    get_settings.cache_clear()
    monkeypatch.setattr(google, "_keys", GooglesKeys)


def id_token(sub="ana", key=KEY, **claims) -> str:
    now = int(time.time())
    about = {"iss": "https://accounts.google.com", "aud": CLIENT, "sub": sub}
    return jwt.encode({**about, "iat": now, "exp": now + 3600, **claims}, key, "RS256")


def sign_in(client, sub="ana", fosforos=200, items=(), gifts=(), token=None):
    phone = {"fosforos": fosforos, "items": list(items), "gifts": list(gifts)}
    body = {"id_token": token or id_token(sub), "phone": phone}
    return client.post("/api/account/sign-in", json=body)


def h(token: str) -> dict[str, str]:
    return {"X-Account-Token": token}


def enter(client, **kwargs) -> dict[str, str]:
    res = sign_in(client, **kwargs)
    assert res.status_code == 200, res.text
    return h(res.json()["token"])


def say(client, headers, *gifts):
    return client.post("/api/account/gifts", headers=headers, json={"gifts": list(gifts)})


def pay(client, headers, kind="wait", what="1", fosforos=50):
    body = {"kind": kind, "what": what, "fosforos": fosforos}
    return client.post("/api/account/spend", headers=headers, json=body)


def rows(table) -> int:
    with Session(get_engine()) as db:
        return db.exec(select(func.count()).select_from(table)).one()


# --- Signing in ---


def test_the_first_time_the_account_takes_what_the_phone_had(client):
    body = sign_in(client, fosforos=700, items=[ITEM], gifts=[GIFT]).json()
    assert body["imported"] is True
    assert body["account"] == {"fosforos": 700, "items": [ITEM], "gifts": [GIFT]}


def test_it_is_taken_once_per_account_whatever_the_phone(client):
    sign_in(client, fosforos=700)
    again = sign_in(client, fosforos=900, items=[ITEM], gifts=[GIFT]).json()
    assert again["imported"] is False
    assert again["account"] == {"fosforos": 700, "items": [], "gifts": []}
    assert (rows(Account), rows(AccountSession)) == (1, 2)


def test_an_empty_phone_counts_as_the_first_time(client):
    sign_in(client, fosforos=0)
    assert sign_in(client, fosforos=900).json()["account"]["fosforos"] == 0


def test_a_made_up_balance_stops_at_the_limit(client):
    assert sign_in(client, fosforos=10**9).json()["account"]["fosforos"] == ledger.IMPORT_MAX


def test_who_won_more_than_the_limit_with_achievements_keeps_it(client):
    won = ledger.WELCOME + sum(ledger.GIFTS.values())
    assert won > ledger.IMPORT_MAX
    one = sign_in(client, fosforos=won, gifts=ledger.GIFTS).json()["account"]
    assert one["fosforos"] == won
    other = sign_in(client, "beto", won, [ITEM], ledger.GIFTS).json()["account"]
    assert other["fosforos"] == won - PRICE


def test_what_the_server_doesnt_know_isnt_taken(client):
    body = sign_in(client, items=["skin-nobody"], gifts=["nothing"]).json()
    assert body["account"] == {"fosforos": 200, "items": [], "gifts": []}


@pytest.mark.parametrize(
    "wrong",
    [
        lambda: id_token(aud="another.apps.googleusercontent.com"),
        lambda: id_token(iss="https://example.com"),
        lambda: id_token(exp=int(time.time()) - 60),
        lambda: id_token(key=OTHER_KEY),
        lambda: jwt.encode({"sub": "ana", "aud": CLIENT}, KEY, "RS256"),
        lambda: jwt.encode({"sub": "ana", "aud": CLIENT}, "x" * 32, "HS256"),
        lambda: "nonsense",
    ],
    ids=["other-app", "other-issuer", "expired", "other-key", "no-dates", "other-kind", "text"],
)
def test_only_googles_word_for_this_app_is_believed(client, wrong):
    assert sign_in(client, token=wrong()).status_code == 401
    assert rows(Account) == 0


def test_without_google_there_are_no_accounts(client, monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "")
    get_settings.cache_clear()
    assert sign_in(client).status_code == 503
    assert client.get("/api/account/deletion").status_code == 503


def test_google_not_answering_isnt_the_players_fault(client, monkeypatch):
    class Down:
        def get_signing_key_from_jwt(self, token):
            raise jwt.PyJWKClientConnectionError("down")

    monkeypatch.setattr(google, "_keys", Down)
    assert sign_in(client).status_code == 503


def test_the_token_is_only_kept_hashed(client):
    token = enter(client)["X-Account-Token"]
    with Session(get_engine()) as db:
        assert db.exec(select(AccountSession.token_hash)).one() != token


# --- The session ---


def aged(delta: timedelta) -> None:
    with Session(get_engine()) as db:
        db.exec(update(AccountSession).values(expires_at=utcnow() + delta))
        db.commit()


def test_a_wrong_or_old_token_isnt_signed_in(client):
    headers = enter(client)
    assert say(client, h("other")).status_code == 401
    aged(-timedelta(seconds=1))
    assert say(client, headers).status_code == 401


def test_using_it_keeps_it_alive(client):
    headers = enter(client)
    aged(timedelta(days=1))
    assert say(client, headers).status_code == 200
    with Session(get_engine()) as db:
        assert db.exec(select(AccountSession.expires_at)).one() > utcnow() + SESSION - RENEW


def test_signing_out_ends_only_that_device(client):
    one, other = enter(client), enter(client)
    for _ in range(2):
        assert client.post("/api/account/sign-out", headers=one).status_code == 204
    assert (say(client, one).status_code, say(client, other).status_code) == (401, 200)


# --- What comes in and what goes out ---


def test_a_gift_is_paid_once_at_the_servers_price(client):
    headers = enter(client)
    for _ in range(2):
        account = say(client, headers, GIFT, GIFT, "nothing").json()
        assert account == {"fosforos": 200 + PRIZE, "items": [], "gifts": [GIFT]}


def test_a_gift_the_phone_had_been_paid_isnt_paid_again(client):
    headers = enter(client, gifts=[GIFT])
    assert say(client, headers, GIFT).json()["fosforos"] == 200


def test_a_thing_is_bought_once(client):
    headers = enter(client, fosforos=PRICE + 10)
    for _ in range(2):
        account = pay(client, headers, "item", ITEM, PRICE).json()
        assert (account["fosforos"], account["items"]) == (10, [ITEM])


@pytest.mark.parametrize(("what", "price"), [(ITEM, PRICE - 1), ("skin-nobody", 1)])
def test_a_thing_costs_what_the_server_says(client, what, price):
    headers = enter(client, fosforos=5000)
    assert pay(client, headers, "item", what, price).status_code == 409
    assert say(client, headers).json()["fosforos"] == 5000


def test_what_isnt_kept_is_paid_once_per_payment(client):
    headers = enter(client)
    assert pay(client, headers, "wait", "a", 50).json()["fosforos"] == 150
    assert pay(client, headers, "wait", "a", 50).json()["fosforos"] == 150
    assert pay(client, headers, "rename", "a", 100).json()["fosforos"] == 50


def test_nobody_spends_what_they_dont_have(client):
    headers = enter(client)
    assert pay(client, headers, fosforos=201).status_code == 409
    assert pay(client, headers, fosforos=200).json()["fosforos"] == 0


@pytest.mark.parametrize(
    ("kind", "fosforos"), [("wait", 0), ("wait", -50), ("gift", 5), ("import", 5)]
)
def test_a_payment_never_gives(client, kind, fosforos):
    headers = enter(client)
    assert pay(client, headers, kind, fosforos=fosforos).status_code == 422


def test_two_phones_at_once_cant_spend_the_same_fosforos(client):
    phones = [enter(client) for _ in range(6)]
    together, answers = Barrier(len(phones)), []

    def buy(i: int) -> None:
        together.wait()
        answers.append(pay(client, phones[i], what=str(i), fosforos=100).status_code)

    threads = [Thread(target=buy, args=(i,)) for i in range(len(phones))]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert sorted(answers) == [200, 200, 409, 409, 409, 409]
    assert say(client, phones[0]).json()["fosforos"] == 0


# --- Deleting it ---


def test_deleting_leaves_nothing_on_any_device(client):
    one, other, stranger = enter(client), enter(client), enter(client, sub="beto")
    say(client, one, GIFT)
    assert client.delete("/api/account", headers=one).status_code == 204
    assert say(client, other).status_code == 401
    assert (rows(Account), rows(AccountSession)) == (1, 1)
    with Session(get_engine()) as db:
        owners = db.exec(select(col(AccountMovement.account_id)).distinct()).all()
    assert len(owners) == 1
    assert say(client, stranger).status_code == 200


def test_deleting_from_the_web_needs_only_google(client):
    headers = enter(client)
    page = client.get("/api/account/deletion")
    assert page.headers["content-type"].startswith("text/html")
    assert CLIENT in page.text
    gone = [
        client.post("/api/account/deletion", json={"id_token": id_token()}).status_code
        for _ in range(2)
    ]
    assert gone == [204, 404]
    assert say(client, headers).status_code == 401
    assert (rows(Account), rows(AccountMovement)) == (0, 0)


def test_the_phones_app_may_call_it(client):
    ask = {
        "Origin": "https://localhost",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "x-account-token,content-type",
    }
    res = client.options("/api/account/spend", headers=ask)
    assert res.headers["access-control-allow-origin"] == "https://localhost"
