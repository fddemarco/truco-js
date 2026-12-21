"""Any table game's routes, on the server or offline (`app/games/local.py`, the same JSON),
behind one interface: the `api` fixture (`conftest.py`) runs a test both ways."""

from tests.test_local import Browser


class Api:
    """The server's TestClient or the browser's LocalTables, behind one interface."""

    def __init__(self, client=None, browser: Browser | None = None) -> None:
        self.client, self.browser = client, browser

    def post(self, path, body, token=None):
        headers = {"X-Seat-Token": token} if token else {}
        if self.browser is not None:
            return self.browser.post(path, headers, body)
        return self.client.post(path, json=body, headers=headers)

    def get(self, path, token=None, params=None):
        headers = {"X-Seat-Token": token} if token else {}
        if self.browser is not None:
            return self.browser.get(path, headers, params)
        return self.client.get(path, headers=headers, params=params)
