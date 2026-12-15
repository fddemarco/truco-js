"""Modo Fiesta (Party Mode): a hidden deck of modifiers revealed as the partido goes on.

The design is in docs/party-mode.md. `base` has the plug-in interface (`Modifier`, `register`,
`REGISTRY`), `run` the run (draft, reveals, grants; importing it loads the catalogue), `mano` what
a `Contest` asks during a mano, `setup` the game's options, and `modifiers/` the catalogue: one
class per modifier. Nothing here imports web or database code (Pyodide runs it).

This package's `__init__` imports nothing, so `config.py` can import `party.setup` without
loading the engine.
"""
