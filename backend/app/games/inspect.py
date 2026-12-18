"""Work out a game's state from a bug report (the table menu's "Informe de depuración", or
`window.__trucoReport()` in the browser; see `frontend/src/lib/debugReport.ts`).

    uv run python -m app.games.inspect report.json            # the state, as a summary
    uv run python -m app.games.inspect report.json --view 0   # seat 0's view, as the API's JSON
    uv run python -m app.games.inspect report.json --logs     # the tab's log, engine lines too

An offline game's report carries the game as the browser saved it (the worker's pickle): it is
loaded back here with the same code, so every hand, the Modo Fiesta deck and the legal moves
can be read, and `load(report)` gives the `GameSession` to replay from in a test. An online
game's report has the last view the table drew (its state lives in the server's database).
"""

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from app.games.local import LocalTables
from app.games.platform import now_ms
from app.games.session import GameSession
from app.games.views import build_view


def load(report: dict[str, Any]) -> GameSession | None:
    """The offline game a report saved, loaded back; None if it has none or it doesn't load
    with this version of the code."""
    saved, game_id = report.get("saved"), report.get("game_id")
    if not saved or not game_id:
        return None
    tables = LocalTables()
    if not tables.restore(game_id, saved):
        return None
    game = tables.games[game_id]
    return game if isinstance(game, GameSession) else None  # only truco has reports so far


def _card(c: dict[str, Any] | Any) -> str:
    if isinstance(c, dict):
        return f"{c['number']} {c['suit']}" if c.get("number") else "(boca abajo)"
    return str(c)


def summary(game: GameSession) -> str:
    """Everything that decides what happens next, readable."""
    m, contest = game.match, game.contest()
    out = [
        f"game {game.id}: {game.config.format} {game.config.mode}, "
        f"{len(game.seats)} seats, target {m.config.scoring.target}",
        f"score {list(m.score)}, mano {len(m.history) + (1 if m.hand else 0)} "
        f"({game.match.hand_kind}), finished: {m.result is not None}",
        f"version {game.version}, deal_at {game.deal_at}",
    ]
    if contest is not None:
        out.append(
            f"phase {contest.phase}, to_act {contest.to_act}, results {contest.results}, "
            f"rounds {[[(s, str(c)) for s, c in r] for r in contest.rounds]}"
        )
    for i, s in enumerate(game.seats):
        who = s.kind + (f" ({s.client_bot})" if s.client_bot else "")
        hand = ", ".join(map(str, game.cards_of(i)))
        played = ", ".join(map(str, game.played(i)))
        out.append(f"  seat {i} team {i % 2} {s.name} [{who}]: hand [{hand}] played [{played}]")
    run = getattr(m, "party", None)
    if run is not None:
        out.append(
            f"Modo Fiesta: deck {run.deck}, revealed {[(r.id, r.team, r.at) for r in run.revealed]}"
            f", next_at {run.next_at}, charges {[[c.id for c in run.charges[t]] for t in (0, 1)]}"
        )
        if run.mano is not None and run.mano.reactions:
            r = run.mano.reactions[0]
            out.append(f"  waiting for seat {r.seat} to answer {r.power}: {r.options}")
    if contest is not None and contest.to_act is not None:
        out.append(f"legal moves of seat {contest.to_act}: {contest.legal_actions(contest.to_act)}")
    out.append("last events:")
    for e in game.events[-15:]:
        fields = {k: v for k, v in e.model_dump(mode="json").items() if v is not None}
        out.append(f"  {fields}")
    return "\n".join(out)


def _view_summary(view: dict[str, Any]) -> str:
    seats = [
        f"  seat {s['seat']} {s['name']} [{s['kind']}]: played "
        f"[{', '.join(_card(c) for c in s['played'])}]"
        for s in view["seats"]
    ]
    return "\n".join(
        [
            f"game {view['id']} (last view drawn, version {view['version']}): {view['format']} "
            f"{view['mode']}, score {view['score']}, mano {view['hand_number']}, "
            f"to_act {view['to_act']}, me {view['me']}",
            f"my cards [{', '.join(_card(c) for c in view.get('my_cards') or [])}]",
            *seats,
            f"party {json.dumps(view.get('party'))}",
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
        print(build_view(game, args.view, None, now_ms()).model_dump_json(indent=2))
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
