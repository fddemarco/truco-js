"""Conga's recorded tables (`golden_tables.py`): chinchón's players at conga's table."""

from typing import Any

from experiments.golden_chinchon_tables import ChinchonTable
from experiments.golden_tables import main


class CongaTable(ChinchonTable):
    game = "conga"
    matches = 40  # its hard bot takes long

    def kinds(self, places: int, people: int) -> list[str]:
        """Conga has no bots that play in the browser."""
        return [k if k == "human" else "bot" for k in super().kinds(places, people)]

    def options(self) -> dict[str, Any]:
        pick = self.pick
        return {
            "deck": pick.choice([40, 48, 50]),
            "limit": pick.choice([70, 100, 150]),
            "rejoin": pick.random() < 0.6,
        }


if __name__ == "__main__":
    main(CongaTable)
