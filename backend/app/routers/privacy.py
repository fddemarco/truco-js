"""The privacy policy, a plain page in Spanish and English (app/accounts/privacy.html). Google Play
and Google's sign-in ask for its address, and the app links to it. Whatever is kept about players
has to be in it: change it, and its date, in the same pull request."""

from html import escape
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import HTMLResponse

from app import accounts
from app.config import get_settings

router = APIRouter(prefix="/privacy", tags=["account"])

POLICY = Path(accounts.__path__[0]) / "privacy.html"


@router.get("", response_class=HTMLResponse, summary="The privacy policy")
def policy() -> HTMLResponse:
    """What is kept about players, what for, for how long, and how to delete it. 503
    where no `CONTACT_EMAIL` is set: a policy has to say whom to write to."""
    contact = get_settings().contact_email
    if not contact:
        raise HTTPException(503, "there is no contact for the privacy policy yet")
    page = POLICY.read_text(encoding="utf-8")
    return HTMLResponse(page.replace("CONTACT_EMAIL", escape(contact)))
