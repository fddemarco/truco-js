"""Table views of Modo Fiesta games recorded by the Python engine, for the frontend's tests.

Every modifier is played through a seeded partido (the harness of
`backend/tests/test_party_every_modifier.py`: that modifier alone in the deck, revealed at the
first points, a random human against server bots), cycling through the formats and modes it
can be drawn for, and the views that show it at work are kept: its reveal, a power used, a
reaction waiting, a card it marked. `frontend/src/lib/components/party/PartyTables.test.ts`
draws each one with the real table, so a view the UI can't draw fails CI.

Run it again after changing the views or a modifier:

    make party-views    # cd backend && uv run python ../experiments/party_views.py
"""

import argparse
import json
import logging
import sys
from pathlib import Path
from unittest import mock

import structlog

BACKEND = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

from app.games import local  # noqa: E402
from app.truco.party.run import catalogue  # noqa: E402
from tests.test_party_every_modifier import configs, play  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "frontend/src/lib/components/party/views.json"
EVENTS = 20  # the move log's tail is enough to draw the table


def slim(view: dict) -> dict:
    """What the table draws: the steps (views of their own) and old events are left out."""
    return {**view, "steps": [], "base": None, "events": view["events"][-EVENTS:]}


def record(samples: int) -> list[dict]:
    out = []
    for i, mod_id in enumerate(sorted(cls.id for cls in catalogue())):
        options = configs(mod_id)
        fmt, mode = options[i % len(options)]
        seed = sum(map(ord, mod_id))
        for tried in range(seed, seed + 20):  # a partido can end before the reveal
            if views := play([mod_id], fmt, mode, tried, samples=samples)["samples"]:
                break
        else:
            raise SystemExit(f"{mod_id}: no view showed it at work (seeds from {seed})")
        out += [{"modifier": mod_id, "format": fmt, "mode": mode, "view": slim(v)} for v in views]
        print(f"{mod_id:22} {fmt:10} {mode:11} {len(views)} views", file=sys.stderr)
    # Two in the same partido: the second, once the first is over.
    for seed in range(50):
        views = play(["robo", "rebobinar"], "redonda", "strict", seed, samples=200)["samples"]
        twice = [v for v in views if len(v["party"]["revealed"]) == 2]
        if twice:
            out.append(
                {
                    "modifier": "robo+rebobinar",
                    "format": "redonda",
                    "mode": "strict",
                    "view": slim(twice[0]),
                }
            )
            print(f"robo+rebobinar one after the other (seed {seed})", file=sys.stderr)
            break
    else:
        raise SystemExit("no seed revealed two modifiers")
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--samples", type=int, default=3, help="views kept per modifier")
    args = parser.parse_args()
    structlog.configure(wrapper_class=structlog.make_filtering_bound_logger(logging.WARNING))
    with mock.patch.object(local, "now_ms", lambda: 10**15):  # deal as soon as it is due
        views = record(args.samples)
    OUT.write_text(json.dumps(views, separators=(",", ":"), sort_keys=True) + "\n")
    print(f"{len(views)} views -> {OUT}", file=sys.stderr)


if __name__ == "__main__":
    main()
