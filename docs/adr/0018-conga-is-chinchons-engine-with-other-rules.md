# 0018. Conga is chinchón's engine and table with other rules, not a copy

- **Status:** Accepted
- **Date:** 2026-12-22
- **Pull request:** #104

## Context

Every game so far has its own engine package (`app/<game>/`), its own session at the table and its own table in the UI, and `tests/test_layers.py` checks that no game imports another. That keeps each one free to change or to move out.

Conga and chinchón are siblings, so close that some sources give them as one game with two names. What conga changes is small and local: which card is the comodín and what it counts, how the hand opens, when a cut is refused, and that nobody lays cards off after a menos diez. The rest is the same: the juegos and the best way to lay a hand down, the draw, the throw, the count, the partida, what each seat may see, and the table where it is played.

## Decision

- **A game's rules may build on another game's when it is a variant of it.** `app/conga/` subclasses chinchón's `Config`, `Hand` and `Partida` and overrides only what the reglamento says is different; `app/games/conga/` does the same with chinchón's session. The layer test lists that one dependency, in that direction: chinchón's engine imports nothing of conga.
- **Chinchón leaves named seams for it** (`Config.cards`, `Hand._open`, `Hand._lays_off`, `Partida._new_hand`, the session's `_new_partida`, `_choose` and `_piece`) instead of asking which game it is.
- **Conga is still a game of its own to everyone else:** its `GameKind`, its routes, its options in a room, its home, lessons and reglamento, its bots.
- **A move and the view are chinchón's** (`ChinchonPlay`, `ChinchonView`), with `game` saying which is played, so one table in the UI draws both. What it says differently for each is in one file, `lib/chinchon/variants.ts`.

## Options considered

- **A copy of chinchón, changed:** the pattern so far, and conga could then drift freely. But it is about 2,000 lines of engine, session and table, and every fix to the juegos or the count would have to be made twice.
- **Conga as options of chinchón** (a comodín, an opening and cut rules to choose): the least code, but the hub would have no conga, chinchón's setup would fill with rules nobody mixes, and its engine would carry conditions for a game it isn't.
- **A shared package for both** (`app/rummy/`): cleaner on paper, but it moves chinchón, whose saved games are pickled by module path, for one more game. Worth doing if a third of the family arrives.
- **A variant built on chinchón's classes** (chosen).

## Consequences

- A fix in the juegos, the count or the table reaches both games, and so does a mistake: a change to chinchón's engine must keep both games' tests passing.
- The two can't be split into separate packages without taking chinchón along with conga.
- The API's names show the origin: a conga's view has a `chinchon` flag for the winning seven-card escalera, and its schema is `ChinchonView`. Documented in `docs/api.md`.
- A `CongaSession` is a `ChinchonSession`, so `as_kind` compares the game as well as the class: chinchón's play route answers 404 for a conga table.
- Chinchón's browser bots, lab and Modo Fiesta don't come along: their TypeScript engine plays only chinchón's rules. Conga's dificil bot is a Python port of the weights the lab tuned for chinchón.
- This isn't a licence to import any other game: only a variant builds on its original, and the layer test must name it.
