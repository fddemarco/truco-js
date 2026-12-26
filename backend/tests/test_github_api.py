"""Signing in with GitHub to publish from /dev (app/routers/github.py)."""

import pytest

from app.config import get_settings
from app.routers import github

SIGN_IN = {"code": "abc", "code_verifier": "v" * 43, "redirect_uri": "https://x.test/dev"}


@pytest.fixture
def set_up(client, monkeypatch):
    monkeypatch.setenv("GITHUB_CLIENT_ID", "Iv1.id")
    monkeypatch.setenv("GITHUB_CLIENT_SECRET", "shh")
    get_settings.cache_clear()
    return client


def test_nothing_is_there_where_it_is_not_set_up(client, monkeypatch):
    monkeypatch.setenv("GITHUB_CLIENT_ID", "")
    monkeypatch.setenv("GITHUB_CLIENT_SECRET", "")
    get_settings.cache_clear()
    assert client.get("/api/github/app").status_code == 404
    assert client.post("/api/github/token", json=SIGN_IN).status_code == 404


def test_the_app_is_told_without_its_secret(set_up):
    app = set_up.get("/api/github/app").json()
    assert app == {"client_id": "Iv1.id", "repo": "fddemarco/truco-js"}


def test_a_code_becomes_a_token(set_up, monkeypatch):
    asked = []
    monkeypatch.setattr(
        github, "ask_github", lambda form: asked.append(form) or {"access_token": "ghu_1"}
    )
    answer = set_up.post("/api/github/token", json=SIGN_IN)
    assert answer.json() == {"token": "ghu_1"}
    assert answer.headers["cache-control"] == "no-store"
    assert asked == [{"client_id": "Iv1.id", "client_secret": "shh", **SIGN_IN}]


def test_a_code_github_refuses_is_a_400(set_up, monkeypatch):
    # GitHub answers 200 with the error in the body.
    monkeypatch.setattr(github, "ask_github", lambda _: {"error": "bad_verification_code"})
    assert set_up.post("/api/github/token", json=SIGN_IN).status_code == 400


def test_github_down_is_a_502(set_up, monkeypatch):
    def down(_):
        raise TimeoutError

    monkeypatch.setattr(github, "ask_github", down)
    assert set_up.post("/api/github/token", json=SIGN_IN).status_code == 502
