"""Modo Fiesta's game-agnostic core (docs/party-mode.md §1, §2, §11): what a modifier is (scope,
kind, grant, power), the run's setup (intensity), the hidden deck's draft by power budget, the
reveal schedule and the biased sorteo. Each game's modifiers and their hooks live with its rules
(`app/truco/party/`, `app/escoba/party.py`, `app/chinchon/party.py`). No web, DB or game
imports."""
