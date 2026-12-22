"""Casita robada: the engine. The rules are `docs/reglamento-casita-robada.md`, cited as (R4.2).

Pure Python on the shared deck (`app.cards`): no web or database imports, so the server,
the offline table in the browser (Pyodide) and the bots share it.
"""
