"""Signing in with GitHub, for /dev to open a pull request as whoever publishes
(docs/adr/2026-12-26-dev-publishes-with-a-pull-request.md).

GitHub gives a token only to who knows the GitHub App's secret, so this swap can't be done in the
browser. It is all the server does: it keeps no token and no user, and what the token may do is
GitHub's to say (only what both that person and the app can do in the repository).
"""

import json
import urllib.parse
import urllib.request

import structlog
from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field

from app.config import get_settings
from app.ratelimit import rate_limited

router = APIRouter(prefix="/github", tags=["github"])
log = structlog.get_logger("app")

TOKEN_URL = "https://github.com/login/oauth/access_token"  # noqa: S105 (an address, no secret)


class GitHubAppRead(BaseModel):
    client_id: str
    repo: str = Field(description="Where pull requests are opened: `owner/name`.")


class GitHubSignIn(BaseModel):
    code: str = Field(min_length=1, max_length=200)
    code_verifier: str = Field(min_length=43, max_length=128)
    redirect_uri: str = Field(max_length=300)


class GitHubTokenRead(BaseModel):
    token: str


def ask_github(form: dict[str, str]) -> dict:
    request = urllib.request.Request(
        TOKEN_URL,
        data=urllib.parse.urlencode(form).encode(),
        headers={"Accept": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=10) as answer:  # noqa: S310 (a fixed https URL)
        return json.load(answer)


@router.get("/app", summary="The GitHub App /dev signs in with")
def github_app() -> GitHubAppRead:
    """404 where it isn't set up (`GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`)."""
    settings = get_settings()
    if not (settings.github_client_id and settings.github_client_secret):
        raise HTTPException(404, "publishing isn't set up here")
    return GitHubAppRead(client_id=settings.github_client_id, repo=settings.github_repo)


@router.post(
    "/token",
    dependencies=[rate_limited("github")],
    summary="Finish signing in with GitHub",
)
def github_token(body: GitHubSignIn, response: Response) -> GitHubTokenRead:
    """Swap the `code` GitHub came back with for that person's token. The server doesn't keep it.
    400 when GitHub refuses the code, 502 when it doesn't answer, 404 where it isn't set up."""
    client_id = github_app().client_id
    try:
        answer = ask_github(
            {
                "client_id": client_id,
                "client_secret": get_settings().github_client_secret or "",
                **body.model_dump(),
            }
        )
    except (OSError, ValueError) as e:
        log.warning("github.unreachable", error=type(e).__name__)
        raise HTTPException(502, "GitHub didn't answer") from e
    if not (token := answer.get("access_token")):
        log.warning("github.refused", error=answer.get("error"))
        raise HTTPException(400, "GitHub refused the sign-in")
    response.headers["Cache-Control"] = "no-store"
    return GitHubTokenRead(token=token)
