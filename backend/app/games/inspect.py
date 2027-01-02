"""Work out a game's state from a bug report (the table menu's "Informe de depuración", or
`window.__trucoReport()` in the browser; see `frontend/src/lib/debugReport.ts`).

    uv run python -m app.games.inspect report.json            # the state, as a summary
    uv run python -m app.games.inspect report.json --view 0   # seat 0's view, as the API's JSON
    uv run python -m app.games.inspect report.json --logs     # the tab's log, engine lines too

A game with its engine in TypeScript (`saved_by`) is read by `pnpm inspect-report`, in frontend/;
this still prints its log and its last view. Any other offline game's report carries the game as the
browser saved it (the worker's pickle): it is
loaded back here with the same code, so every hand and the legal moves
can be read, and `load(report)` gives the game (any `TableGame`) to replay from in a test. An online
game's report has the last view the table drew (its state lives in the server's database).
"""

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from app.games.local import LocalTables
from app.games.platform import TableGame, now_ms


def load(report: dict[str, Any]) -> TableGame[Any] | None:
    """The offline game a report saved, loaded back; None if it has none or it doesn't load
    with this version of the code."""
    saved, game_id = report.get("saved"), report.get("game_id")
    if not saved or not game_id or report.get("saved_by"):
        return None
    tables = LocalTables()
    if not tables.restore(game_id, saved):
        return None
    return tables.games[game_id]


def _card(c: dict[str, Any] | Any) -> str:
    if isinstance(c, dict):
        return f"{c['number']} {c['suit']}" if c.get("number") else "(mouth abajo)"
    return str(c)


def summary(game: TableGame[Any]) -> str:
    """Everything that decides what happens next, readable (each game's `describe`)."""
    return game.describe()


# The fields every table game's view has (TableView); the rest are the game's own.
SHARED = {"id", "game", "version", "server_ms", "started", "seats", "score", "to_act"}
SHARED |= {"ended", "can_deal", "deal_at", "events", "me", "step", "steps", "base"}


def _view_summary(view: dict[str, Any]) -> str:
    """An online game's last view drawn, for any game: the shared fields, the seats (with
    their played cards where the game has them) and the game's own fields."""
    seats = []
    for s in view["seats"]:
        played = s.get("played")
        cards = f": played [{', '.join(_card(c) for c in played)}]" if played is not None else ""
        seats.append(f"  seat {s['seat']} {s['name']} [{s['kind']}]{cards}")
    own = {k: v for k, v in view.items() if k not in SHARED}
    return "\n".join(
        [
            f"game {view['id']} ({view.get('game', 'truco')}, last view drawn, version "
            f"{view['version']}): score {view.get('score')}, to_act {view.get('to_act')}, "
            f"me {view.get('me')}",
            *seats,
            *(f"{k} {json.dumps(v)}" for k, v in own.items()),
        ]
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n\n")[0])
    parser.add_argument("report", type=Path)
    parser.add_argument("--view", type=int, metavar="SEAT", help="print SEAT's view as JSON")
    parser.add_argument("--logs", action="store_true", help="print the tab's log")
    args = parser.parse_args(argv)
    report = json.loads(args.report.read_text())

    if args.logs:
        for e in report.get("logs", []):
            print(e["ts"], e["level"].upper(), e["event"], json.dumps(e["fields"]))
        return 0
    game = load(report)
    if args.view is not None:
        if game is None:
            print("no saved game in this report (online, or saved by older code)", file=sys.stderr)
            return 1
        view = game._build_view(args.view, None, now_ms())  # pyright: ignore[reportPrivateUsage]
        print(view.model_dump_json(indent=2))
        return 0
    print(f"report {report.get('at')} from {report.get('url')}")
    if game is not None:
        print(summary(game))
    elif report.get("view"):
        print(_view_summary(report["view"]))
    else:
        print("the report has neither a saved game nor a view")
    errors = [e for e in report.get("logs", []) if e["level"] == "error"]
    if errors:
        print(f"{len(errors)} errors in the log, the last: {json.dumps(errors[-1])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
