"""Game state is signed with STATE_KEY: a deploy needs one, and locally a key is made once
and kept, so games survive restarts."""

import hmac
import pickle

import pytest

from app import signing
from app.config import get_settings
from app.main import create_app


def test_a_local_key_is_made_once_and_kept(data_dir):
    sealed = signing.seal({"a": 1})
    assert (data_dir / "state.key").exists()
    signing._key_file.cache_clear()  # a restart
    assert signing.unseal(sealed) == {"a": 1}


def test_another_key_rejects_the_state(data_dir, monkeypatch):
    sealed = signing.seal({"a": 1})
    monkeypatch.setenv("STATE_KEY", "k" * 32)
    get_settings.cache_clear()
    with pytest.raises(signing.BadSignature):
        signing.unseal(sealed)
    with pytest.raises(signing.BadSignature):
        signing.unseal(sealed[:-1] + b".")


def test_a_deploy_without_state_key_fails_at_startup(data_dir, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://u:p@host/db")
    monkeypatch.setenv("STATE_KEY", "")
    get_settings.cache_clear()
    with pytest.raises(RuntimeError, match="STATE_KEY"):
        create_app()


def test_a_short_state_key_is_refused(data_dir, monkeypatch):
    monkeypatch.setenv("STATE_KEY", "too-short")
    get_settings.cache_clear()
    with pytest.raises(ValueError, match="32 characters"):
        get_settings()


def test_each_use_has_its_own_key(data_dir):
    # A MAC made for one use (the access cookie, a client's hash) is never a valid seal.
    uses = {signing.subkey(p) for p in ("game-state", "access", "client-address")}
    assert len(uses) == 3 and signing.state_key() not in uses
    data = pickle.dumps({"a": 1})
    forged = hmac.digest(signing.subkey("access"), data, "sha256") + data
    with pytest.raises(signing.BadSignature):
        signing.unseal(forged)


def test_state_saved_before_the_subkeys_still_loads(data_dir):
    data = pickle.dumps({"a": 1})
    legacy = hmac.digest(signing.state_key(), data, "sha256") + data
    assert signing.unseal(legacy) == {"a": 1}
