"""The Python table still answers the recorded matches as it did. The engine in TypeScript replays
the same file (`lib/truco/engine/golden.test.ts`), so while there are two engines this fails when
only this one changed and `make golden` wasn't run."""

import json
from multiprocessing import get_context

from experiments.golden_tables import OUT, record


def test_every_golden_table_gets_the_same_answers():
    golden = [json.loads(line) for line in OUT.read_text().splitlines()]
    assert golden
    # A process per table: each one changes what chance and the clock are.
    with get_context("spawn").Pool(4, maxtasksperchild=1) as pool:
        played = pool.map(record, [game["seed"] for game in golden], chunksize=1)
    for game, (again, _) in zip(golden, played, strict=True):
        assert json.loads(json.dumps(again)) == game, f"table {game['seed']} changed"
