"""The local bots' presets: the server bots a seat can play as (`bot_preset`)."""

from fastapi import APIRouter

from app.bots.settings import PRESETS, BotPreset

router = APIRouter(prefix="/bots", tags=["bots"])


@router.get("/presets", summary="Local bot presets")
def list_presets() -> list[BotPreset]:
    return PRESETS
