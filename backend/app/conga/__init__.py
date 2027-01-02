"""Conga: the rules (`docs/rulebook-conga.md`, cited as (K5.2)), with no web or database
imports. It is chinchón's sibling and is written as what it changes of chinchón's engine
(`app/chinchon/`), the one game a game's rules may build on (docs/adr/0018).

- `game.py`: the deck with the ace of coins as joker, the hand (the hand opens with eight
  cards, the cuts conga refuses, no cards laid off after a minus ten) and the match.

The melds (`app/chinchon/melds.py`) and the server bots (`app/chinchon/bots.py`) are
chinchón's: they play whatever hand they are given.
"""
