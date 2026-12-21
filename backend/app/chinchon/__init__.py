"""Chinchón: the rules (`docs/reglamento-chinchon.md`, cited as (C5.2)), with no web or
database imports, so the API, the offline table (Pyodide) and the bots share them.

- `cards.py`: the deck (48 cards, plus two comodines, or 40) and what each card is worth.
- `melds.py`: juegos (escaleras and piernas), the best way to lay a hand down, lay-offs.
- `game.py`: a hand (deal, draw, discard, cut, the count) and a partida (hands until one
  player is left).
- `bots.py`: server bots at three levels.
"""
