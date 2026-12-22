"""Conga: the rules (`docs/reglamento-conga.md`, cited as (K5.2)), with no web or database
imports. It is chinchón's sibling and is written as what it changes of chinchón's engine
(`app/chinchon/`), the one game a game's rules may build on (docs/adr/0018).

- `game.py`: the deck with the as de oros as comodín, the hand (the mano opens with eight
  cards, the cuts conga refuses, no cards laid off after a menos diez) and the partida.

The juegos (`app/chinchon/melds.py`) and the server bots (`app/chinchon/bots.py`) are
chinchón's: they play whatever hand they are given.
"""
