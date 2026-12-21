"""Chancho va: the engine. The rules are `docs/reglamento-chancho-va.md`, cited as (V4.2).

Pure Python on the shared deck (`app.cards`): no web or database imports, so the server,
the offline table in the browser (Pyodide) and the bots share it. Time is the caller's: the
engine takes each hand put on the table with the moment it went down (`at`, in ms).
"""
