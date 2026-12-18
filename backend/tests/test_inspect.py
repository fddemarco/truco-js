"""Bug reports (`app/games/inspect.py`): an offline game saved by the browser is loaded back
and its state printed."""

import json

import structlog

from app.games import inspect, local
from app.games.local import LocalTables
from tests.test_games_api import BOT, HUMAN, pick


def choose(actions):
    plain = [a for a in actions if a["kind"] != "usar_poder"]
    return pick(plain) if plain else actions[0]


def offline_report(tmp_path, monkeypatch, **extra) -> tuple[str, dict]:
    monkeypatch.setattr(local, "now_ms", lambda: 10**15)
    tables = LocalTables()

    def call(method, path, body=None, token=None):
        headers = {"X-Seat-Token": token} if token else {}
        raw = tables.request(method, path, {}, headers, json.dumps(body) if body else None)
        return json.loads(raw)["body"]

    seats = [HUMAN, BOT, BOT, BOT, BOT, BOT]
    game = call(
        "POST", "/api/games", {"mode": "strict", "format": "redonda", "seats": seats, **extra}
    )["id"]
    token = call("POST", f"/api/games/{game}/join", {"seat": 0, "name": "Ana"})["token"]
    view = call("GET", f"/api/games/{game}", token=token)
    for _ in range(20):
        if view["to_act"] == 0 and view["actions"]:
            view = call(
                "POST", f"/api/games/{game}/act", {"action": choose(view["actions"])}, token
            )
        else:
            view = call("GET", f"/api/games/{game}", token=token)
    report = {
        "kind": "truco-debug-report",
        "at": "2026-12-16T00:00:00Z",
        "url": f"https://example/play/{game}",
        "game_id": game,
        "seat": 0,
        "view": view,
        "saved": tables.dump(game),
        "logs": [{"ts": "t", "level": "error", "event": "ui.error", "fields": {"message": "x"}}],
    }
    path = tmp_path / "report.json"
    path.write_text(json.dumps(report))
    return str(path), report


def test_a_report_loads_the_offline_game_back(tmp_path, monkeypatch, capsys):
    path, report = offline_report(tmp_path, monkeypatch, party={"seed": 3})
    game = inspect.load(report)
    assert game is not None and game.id == report["game_id"]
    capsys.readouterr()
    assert inspect.main([path]) == 0
    out = capsys.readouterr().out
    assert f"game {game.id}: redonda strict, 6 seats" in out
    assert "Modo Fiesta: deck" in out
    assert "seat 5 team 1" in out
    assert "1 errors in the log" in out


def test_a_report_prints_a_seat_view_and_the_log(tmp_path, monkeypatch, capsys):
    path, _ = offline_report(tmp_path, monkeypatch)
    capsys.readouterr()
    with structlog.testing.capture_logs():  # the game's log lines stay off stdout
        assert inspect.main([path, "--view", "0"]) == 0
    assert json.loads(capsys.readouterr().out)["me"] == 0
    assert inspect.main([path, "--logs"]) == 0
    assert "ERROR ui.error" in capsys.readouterr().out


def test_an_online_report_falls_back_to_the_last_view(tmp_path, monkeypatch, capsys):
    path, report = offline_report(tmp_path, monkeypatch)
    report["saved"] = None
    (tmp_path / "online.json").write_text(json.dumps(report))
    assert inspect.load(report) is None
    assert inspect.main([str(tmp_path / "online.json")]) == 0
    assert "last view drawn" in capsys.readouterr().out


def test_any_table_game_describes_itself_for_a_report(capsys):
    """The reader works for every game: the platform's summary (seats, clock, events) unless
    the game adds its own."""
    from tests.test_platform import Count, bot, human

    game = Count([human(), bot()])
    text = inspect.summary(game)
    assert text.startswith(f"game {game.id} (truco): 2 seats, version")
    assert "  seat 1 " in text and "[bot]" in text
    assert "last events:" in text


def test_an_online_report_of_another_game_prints_its_own_fields(tmp_path, capsys):
    view = {
        "id": "g1",
        "game": "escoba",
        "version": 4,
        "score": [3, 1],
        "to_act": 1,
        "me": 0,
        "seats": [{"seat": 0, "name": "Ana", "kind": "human"}],
        "table_cards": [{"number": 7, "suit": "oro"}],
    }
    report = {"at": "t", "url": "u", "game_id": "g1", "saved": None, "view": view, "logs": []}
    (tmp_path / "r.json").write_text(json.dumps(report))
    assert inspect.main([str(tmp_path / "r.json")]) == 0
    out = capsys.readouterr().out
    assert "game g1 (escoba, last view drawn, version 4)" in out
    assert "seat 0 Ana [human]" in out
    assert 'table_cards [{"number": 7, "suit": "oro"}]' in out
