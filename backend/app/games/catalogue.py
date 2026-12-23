"""Every table game, found by its file: the `ENTRY` of each `app/games/<id>/entry.py`
(`app/games/entry.py`). A game is registered by having one; there is no list to add it to.

The files are looked for on disk, so this works the same on the server and in the browser,
where the offline tables' worker writes the same tree (`frontend/src/lib/local/worker.ts`)."""

from importlib import import_module
from pathlib import Path

from app.games.entry import GameEntry

GAMES: dict[str, GameEntry] = {
    entry.id: entry
    for entry in (
        import_module(f"app.games.{path.parent.name}.entry").ENTRY
        for path in sorted(Path(__file__).parent.glob("*/entry.py"))
    )
}
