from app.bots.settings import BotSettings


def test_presets(client):
    presets = client.get("/api/bots/presets").json()
    assert [p["key"] for p in presets] == [
        "prolijo",
        "envidioso",
        "cauteloso",
        "mentiroso",
        "ahorrativo",
    ]
    assert BotSettings.model_validate(presets[0]["settings"]) == BotSettings()


def test_bots_cant_be_saved(client):
    # Saved bots were removed: only the presets are served.
    assert client.get("/api/bots").status_code in (404, 405)
    bot = {"name": "Mío", "settings": BotSettings().model_dump(mode="json")}
    assert client.post("/api/bots", json=bot).status_code in (404, 405)
