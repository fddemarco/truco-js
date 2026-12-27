# /// script
# requires-python = ">=3.12"
# dependencies = ["httpx>=0.28"]
# ///
"""Upload the chat stickers to Telegram as public packs (docs/android.md, "The stickers").

    TELEGRAM_BOT_TOKEN=... uv run tools/stickers/telegram.py

Each pack belongs to a person, so first that person sends any message to the bot: the newest
private chat with it is whose packs they will be. The names of the packs go to
`frontend/src/lib/stickers/telegram.json`, and with them the app shows its button. A pack that is
already there gets the stickers of now in place of its own, and keeps its link and its players.

The pictures are the ones of `pnpm gen-stickers`. Telegram's rules for them:
https://core.telegram.org/stickers. The methods: https://core.telegram.org/bots/api#stickers
"""

import json
import os
import sys
from pathlib import Path
from typing import Any

import httpx

ROOT = Path(__file__).resolve().parents[2]
PICTURES = ROOT / "frontend/static/stickers"
ANIMATED = ROOT / "assets/stickers"
NAMES = ROOT / "frontend/src/lib/stickers/telegram.json"


class Telegram:
    def __init__(self, token: str, api: str) -> None:
        # The token is part of the address, so an error must never print it.
        self.http = httpx.Client(base_url=f"{api}/bot{token}/", timeout=60)

    def ask(self, method: str, files: dict[str, Any] | None = None, **data: Any) -> Any:
        fields = {k: v if isinstance(v, str) else json.dumps(v) for k, v in data.items()}
        try:
            answer = self.http.post(method, data=fields, files=files).json()
        except (httpx.HTTPError, ValueError) as error:
            sys.exit(f"{method}: no answer from Telegram ({type(error).__name__})")
        if not answer.get("ok"):
            raise Refused(f"{method}: {answer.get('description')}")
        return answer["result"]


class Refused(Exception):
    pass


def owner(telegram: Telegram) -> int:
    """Who last wrote to the bot in private."""
    updates = telegram.ask("getUpdates")
    people = [
        message["from"]
        for update in updates
        if (message := update.get("message")) and message["chat"]["type"] == "private"
    ]
    if not people:
        sys.exit("Nobody has written to the bot: send it any message in Telegram, and try again.")
    print(f"The packs will be {people[-1].get('first_name')}'s")
    return people[-1]["id"]


def picture(pack: dict[str, Any], file: str) -> Path:
    if pack["animated"]:
        return ANIMATED / pack["id"] / Path(file).with_suffix(".webm")
    return PICTURES / pack["id"] / file


def upload(telegram: Telegram, user: int, bot: str, pack: dict[str, Any]) -> str:
    """Create the pack, or put its stickers of now in the one there is. Returns its name."""
    name = f"ignitro_{pack['id']}_by_{bot}"
    kind = "video" if pack["animated"] else "static"
    stickers = []
    for each in pack["stickers"]:
        path = picture(pack, each["file"])
        with path.open("rb") as file:
            sent = telegram.ask(
                "uploadStickerFile",
                files={"sticker": (path.name, file)},
                user_id=user,
                sticker_format=kind,
            )
        stickers.append({"sticker": sent["file_id"], "format": kind, "emoji_list": each["emojis"]})
    try:
        old = telegram.ask("getStickerSet", name=name)["stickers"]
    except Refused:
        telegram.ask(
            "createNewStickerSet", user_id=user, name=name, title=pack["name"], stickers=stickers
        )
        return name
    # The new ones first, so that it is never empty, which would delete it.
    for sticker in stickers:
        telegram.ask("addStickerToSet", user_id=user, name=name, sticker=sticker)
    for sticker in old:
        telegram.ask("deleteStickerFromSet", sticker=sticker["file_id"])
    return name


def main() -> None:
    token = os.environ.get("TELEGRAM_BOT_TOKEN")
    if not token:
        sys.exit("TELEGRAM_BOT_TOKEN is missing: @BotFather gives it with /newbot.")
    telegram = Telegram(token, os.environ.get("TELEGRAM_API", "https://api.telegram.org"))
    try:
        bot = telegram.ask("getMe")["username"]
        user = owner(telegram)
        names = json.loads(NAMES.read_text())
        for pack in json.loads((PICTURES / "packs.json").read_text()):
            names[pack["id"]] = upload(telegram, user, bot, pack)
            NAMES.write_text(json.dumps(names, indent=2) + "\n")
            print(f"https://t.me/addstickers/{names[pack['id']]}")
    except Refused as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
