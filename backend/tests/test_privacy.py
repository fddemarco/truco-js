"""The privacy policy (`/api/privacy`): a public page that names the app, a contact, what is kept
and how it is deleted, in both languages. Google Play asks for each of them."""

from app.config import get_settings
from app.models import Account


def test_the_policy_waits_for_a_contact(client):
    assert client.get("/api/privacy").status_code == 503


def test_the_policy_is_public_and_complete(client, monkeypatch):
    monkeypatch.setenv("CONTACT_EMAIL", "hola@example.com")
    get_settings.cache_clear()
    page = client.get("/api/privacy")
    assert page.status_code == 200
    assert page.headers["content-type"].startswith("text/html")
    spanish, english = page.text.split('<section id="en"')
    assert "Política de privacidad de Ignitro" in spanish
    assert "Ignitro's privacy policy" in english
    for part in (spanish, english):
        assert 'href="mailto:hola@example.com"' in part
        assert 'href="account/deletion"' in part
        assert "Google" in part and "Vercel" in part and "Neon" in part


def test_what_an_account_keeps_is_what_the_policy_says():
    """A new column here is something more that is kept: say it in the policy, then here."""
    assert set(Account.model_fields) == {"id", "google_sub", "created_at", "seen_at"}
