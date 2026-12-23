"""Every table game, found by its file: the `ENTRY` of each `app/games/<id>/entry.py`
(`app/games/entry.py`). A game is registered by having one; there is no list to add it to.

The files are looked for on disk, so this works the same on the server and in the browser,
where the offline tables' worker writes the same tree (`frontend/src/lib/local/worker.ts`).

A game's code is imported the first time its entry is asked for. The server asks for them all as
it starts, to build its routes; a browser only plays one or two, and importing the rest made every
offline game wait (`docs/adr/2026-12-23-the-browser-loads-only-the-game-it-plays.md`)."""

from collections.abc import Iterator, Mapping
from importlib import import_module
from pathlib import Path

from app.games.entry import GameEntry


class Catalogue(Mapping[str, GameEntry]):
    """The games by id. Going over the ids imports none; over the entries, all of them."""

    def __init__(self) -> None:
        found = sorted(Path(__file__).parent.glob("*/entry.py"))
        self._entries: dict[str, GameEntry | None] = dict.fromkeys(p.parent.name for p in found)

    def __getitem__(self, game: str) -> GameEntry:
        entry = self._entries[game]
        if entry is None:
            entry = import_module(f"app.games.{game}.entry").ENTRY
            self._entries[game] = entry
        return entry

    def __iter__(self) -> Iterator[str]:
        return iter(self._entries)

    def __len__(self) -> int:
        return len(self._entries)


GAMES = Catalogue()
