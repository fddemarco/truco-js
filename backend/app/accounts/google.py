"""Who a Google ID token is about. The app and the page to delete an account get the token from
Google, on the player's device, and only this server decides whether to believe it."""

from functools import lru_cache

import jwt

from app.config import get_settings

CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs"
ISSUERS = ["https://accounts.google.com", "accounts.google.com"]
CLOCK_SKEW_S = 10


class NotSetUp(Exception):
    """No GOOGLE_CLIENT_ID: there are no accounts on this server."""


class Unreachable(Exception):
    """Google's keys couldn't be read, so nobody can say whether the token is good."""


class NotGoogles(Exception):
    """Not a token of Google's, for this app, that is still good."""


def client_id() -> str:
    if found := get_settings().google_client_id:
        return found
    raise NotSetUp


@lru_cache
def _keys() -> jwt.PyJWKClient:
    # It keeps Google's public keys for a while, and asks again for one it doesn't know.
    return jwt.PyJWKClient(CERTS_URL, lifespan=3600, timeout=5)


def player_of(id_token: str) -> str:
    """The Google account's own id (`sub`), which never changes. The email can, and isn't read."""
    audience = client_id()
    try:
        claims = jwt.decode(
            id_token,
            _keys().get_signing_key_from_jwt(id_token),
            algorithms=["RS256"],
            audience=audience,
            issuer=ISSUERS,
            leeway=CLOCK_SKEW_S,
            options={"require": ["exp", "iat", "aud", "iss", "sub"]},
        )
    except jwt.PyJWKClientConnectionError as e:
        raise Unreachable from e
    except jwt.PyJWTError as e:
        raise NotGoogles(str(e)) from e
    return claims["sub"]
