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


def sign_in(client, sub="ana", token=None):
    return client.post("/api/account/sign-in", json={"id_token": token or id_token(sub)})


def h(token: str) -> dict[str, str]:
    return {"X-Account-Token": token}


def enter(client, **kwargs) -> dict[str, str]:
    res = sign_in(client, **kwargs)
    assert res.status_code == 200, res.text
    return h(res.json()["token"])


def say(client, headers, *gifts):
    return client.post("/api/account/gifts", headers=headers, json={"gifts": list(gifts)})


def pay(client, headers, kind="wait", what="1", matchsticks=50):
    body = {"kind": kind, "what": what, "matchsticks": matchsticks}
    return client.post("/api/account/spend", headers=headers, json=body)


def rows(table) -> int:
    with Session(get_engine()) as db:
        return db.exec(select(func.count()).select_from(table)).one()


# --- Signing in ---


def test_a_new_account_starts_with_the_same_as_any_other(client):
    account = sign_in(client).json()["account"]
    assert account == {"matchsticks": ledger.WELCOME, "items": [], "gifts": []}


def test_it_starts_only_once_whatever_the_phone(client):
    pay(client, enter(client), matchsticks=50)
    assert sign_in(client).json()["account"]["matchsticks"] == ledger.WELCOME - 50
    assert (rows(Account), rows(AccountSession)) == (1, 2)


def test_what_the_phone_says_it_has_is_not_listened_to(client):
    body = {"id_token": id_token(), "phone": {"matchsticks": 9000}, "matchsticks": 9000}
    answer = client.post("/api/account/sign-in", json=body).json()
    assert answer["account"]["matchsticks"] == ledger.WELCOME


def test_deleting_and_coming_back_starts_again(client):
    headers = enter(client)
    pay(client, headers, matchsticks=50)
    client.delete("/api/account", headers=headers)
    assert sign_in(client).json()["account"]["matchsticks"] == ledger.WELCOME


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
        assert account == {"matchsticks": 200 + PRIZE, "items": [], "gifts": [GIFT]}


def test_a_thing_is_bought_once(client):
    headers = enter(client)
    say(client, headers, GIFT)
    left = ledger.WELCOME + PRIZE - PRICE
    for _ in range(2):
        account = pay(client, headers, "item", ITEM, PRICE).json()
        assert (account["matchsticks"], account["items"]) == (left, [ITEM])


@pytest.mark.parametrize(("what", "price"), [(ITEM, PRICE - 1), ("skin-nobody", 1)])
def test_a_thing_costs_what_the_server_says(client, what, price):
    headers = enter(client)
    assert pay(client, headers, "item", what, price).status_code == 409
    assert say(client, headers).json()["matchsticks"] == ledger.WELCOME


def test_what_isnt_kept_is_paid_once_per_payment(client):
    headers = enter(client)
    assert pay(client, headers, "wait", "a", 50).json()["matchsticks"] == 150
    assert pay(client, headers, "wait", "a", 50).json()["matchsticks"] == 150
    assert pay(client, headers, "rename", "a", 100).json()["matchsticks"] == 50


def test_nobody_spends_what_they_dont_have(client):
    headers = enter(client)
    assert pay(client, headers, matchsticks=201).status_code == 409
    assert pay(client, headers, matchsticks=200).json()["matchsticks"] == 0


@pytest.mark.parametrize(
    ("kind", "matchsticks"), [("wait", 0), ("wait", -50), ("gift", 5), ("welcome", 5)]
)
def test_a_payment_never_gives(client, kind, matchsticks):
    headers = enter(client)
    assert pay(client, headers, kind, matchsticks=matchsticks).status_code == 422


def test_two_phones_at_once_cant_spend_the_same_matchsticks(client):
    phones = [enter(client) for _ in range(6)]
    together, answers = Barrier(len(phones)), []

    def buy(i: int) -> None:
        together.wait()
        answers.append(pay(client, phones[i], what=str(i), matchsticks=100).status_code)

    threads = [Thread(target=buy, args=(i,)) for i in range(len(phones))]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert sorted(answers) == [200, 200, 409, 409, 409, 409]
    assert say(client, phones[0]).json()["matchsticks"] == 0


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


def test_what_an_account_keeps_is_what_the_policy_says():
    """A new column here is something more that is kept: say it in the privacy policy, which is in
    the ignitro-web repository (`.claude/rules/accounts.md`), then here."""
    assert set(Account.model_fields) == {"id", "google_sub", "created_at", "seen_at"}
