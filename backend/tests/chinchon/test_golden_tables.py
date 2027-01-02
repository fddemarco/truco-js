"""The Python table still answers the recorded matches as it did. The engine in TypeScript replays
the same file (`lib/chinchon/engine/golden.jsonl`), so while there are two engines this fails when
only this one changed and `make golden` wasn't run."""

from experiments.golden_chinchon_tables import ChinchonTable
from experiments.golden_tables import changed


def test_every_golden_table_gets_the_same_answers():
    assert changed(ChinchonTable) == []
