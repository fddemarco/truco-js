"""Request tracing and frontend log intake (app/observability.py, app/routers/logs.py)."""

from structlog.testing import capture_logs


def test_every_response_carries_a_request_id(client):
    res = client.get("/api/health")
    assert len(res.headers["x-request-id"]) >= 8
    traced = client.get("/api/health", headers={"X-Request-ID": "abc123"})
    assert traced.headers["x-request-id"] == "abc123"  # a caller's id is kept, for tracing


def test_every_response_says_how_long_the_server_took(client):
    # The table's ping splits a round trip into the network's share and the server's.
    res = client.get("/api/health")
    name, dur = res.headers["server-timing"].split(";dur=")
    assert name == "app"
    assert float(dur) >= 0


def test_requests_and_game_actions_are_logged_with_their_context(client):
    with capture_logs() as logs:
        res = client.post(
            "/api/games",
            json={"seats": [{"kind": "human"}] + [{"kind": "bot", "bot_preset": "prolijo"}] * 5},
            headers={"X-Request-ID": "req-1"},
        )
    game = res.json()["id"]
    created = next(e for e in logs if e["event"] == "game.created")
    assert created["game_id"] == game and created["bots"] == 5
    access = next(e for e in logs if e["event"] == "http.request")
    assert access["status"] == 201 and access["path"] == "/api/games"
    assert "duration_ms" in access


def test_rejected_moves_are_logged_as_warnings(client):
    game = client.post(
        "/api/games",
        json={"seats": [{"kind": "human"}] + [{"kind": "bot", "bot_preset": "prolijo"}] * 5},
    ).json()["id"]
    token = client.post(f"/api/games/{game}/join", json={"seat": 0}).json()["token"]
    with capture_logs() as logs:
        client.post(
            f"/api/games/{game}/act",
            headers={"X-Seat-Token": token},
            json={"action": {"kind": "vale_cuatro"}},
        )
    rejected = [e for e in logs if e["event"] == "game.action_rejected"]
    assert rejected and rejected[0]["log_level"] == "warning" and rejected[0]["seat"] == 0


def test_frontend_logs_are_written_with_their_session(client):
    batch = {
        "session_id": "s-1",
        "entries": [
            {
                "ts": "2026-11-07T10:00:00Z",
                "level": "info",
                "event": "beat.start",
                "fields": {"kind": "truco", "seat": 3, "event": "overwrite?"},
            },
            {
                "ts": "2026-11-07T10:00:01Z",
                "level": "error",
                "event": "ui.error",
                "fields": {"stack": "x" * 5000},
            },
        ],
    }
    with capture_logs() as logs:
        assert client.post("/api/logs", json=batch).status_code == 204
    beat, error = [e for e in logs if e.get("source") == "frontend"]
    assert beat["event"] == "beat.start" and beat["session_id"] == "s-1" and beat["seat"] == 3
    assert error["log_level"] == "error" and len(error["stack"]) <= 2000


def test_frontend_fields_cannot_clash_with_record_keys(client):
    # A ui.error carrying `source` used to 500 the whole batch and lose the stack.
    fields = {"source": "app.js", "session_id": "x", "client_ts": "y", "logger": "z", "line": 7}
    batch = {
        "session_id": "s-1",
        "entries": [{"ts": "t", "level": "error", "event": "ui.error", "fields": fields}],
    }
    with capture_logs() as logs:
        assert client.post("/api/logs", json=batch).status_code == 204
    [entry] = [e for e in logs if e.get("event") == "ui.error"]
    assert entry["source"] == "frontend" and entry["session_id"] == "s-1" and entry["line"] == 7


def test_a_frontend_request_id_cannot_pass_for_the_servers(client):
    batch = {
        "session_id": "s-1",
        "entries": [
            {"ts": "t", "level": "info", "event": "api.request", "fields": {"request_id": "c-9"}}
        ],
    }
    with capture_logs() as logs:
        res = client.post("/api/logs", json=batch, headers={"X-Request-ID": "srv-1"})
        assert res.status_code == 204
    [entry] = [e for e in logs if e.get("event") == "api.request"]
    assert entry["client_request_id"] == "c-9" and "request_id" not in entry


def test_frontend_log_batches_are_bounded(client):
    entry = {"ts": "t", "level": "info", "event": "x"}
    too_many = {"session_id": "s", "entries": [entry] * 101}
    assert client.post("/api/logs", json=too_many).status_code == 422
    bad_level = {"session_id": "s", "entries": [{**entry, "level": "fatal"}]}
    assert client.post("/api/logs", json=bad_level).status_code == 422


def test_rotating_the_log_keeps_the_previous_run(data_dir):
    from app.config import get_settings
    from app.observability import rotate_log

    settings = get_settings()
    rotate_log(settings)  # no file yet: nothing to do
    assert not settings.log_path.exists()
    settings.log_path.parent.mkdir(parents=True)
    for run in ("first run\n", "second run\n"):
        settings.log_path.write_text(run)
        rotate_log(settings)
    assert settings.log_path.read_text() == ""
    assert settings.log_path.with_name("app.jsonl.1").read_text() == "second run\n"
    assert settings.log_path.with_name("app.jsonl.2").read_text() == "first run\n"


def test_the_log_file_rotates_at_its_size_limit(data_dir, monkeypatch):
    import logging

    from app.config import get_settings
    from app.observability import configure_logging

    monkeypatch.setenv("LOG_MAX_MB", "0.001")  # 1 kB
    monkeypatch.setenv("LOG_BACKUPS", "2")
    get_settings.cache_clear()
    settings = get_settings()
    configure_logging(settings)
    for i in range(100):
        logging.getLogger("test").warning("filler %d %s", i, "x" * 50)
    logs = sorted(p.name for p in settings.log_path.parent.iterdir())
    assert logs == ["app.jsonl", "app.jsonl.1", "app.jsonl.2"]
    assert settings.log_path.stat().st_size <= 1000
