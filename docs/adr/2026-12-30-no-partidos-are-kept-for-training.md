# No partidos are kept for training

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

When a player beat the champion one against one, the browser sent the whole partido to the server, which replayed it and kept it in Neon (`training_game`) as material for stronger bots. It needed two routes, a record inside every strict 1 v 1 game, a second replayer of the rules and a rate limit.

It gave little back. Nine partidos were kept in nine days, all from one player. The bots train on millions of partidos of their own, and keeping only wins hides how often people lose.

## Decision

The server keeps no finished partidos. The routes `POST /api/training/wins` and `GET /api/games/{id}/record` are gone, and so is the record. Migration 0008 drops the `training_game` table and its rows.

## Options considered

- **Stop saving, and keep the table:** the rows stay in a table that no code reads, and the models no longer match the schema.
- **Save every partido, losses too:** more useful to measure the bots against people, but it is a feature of its own, with the player's consent and the privacy policy to settle first.
- **Remove it all** (chosen).

## Consequences

- The kept partidos are deleted for good when this deploys. Going back to an older version brings back the table, empty.
- The database holds running games and rooms, request counts, accounts (off for now) and the win-rate table.
- Games saved before this carry the old record in their pickle, so the name `TrainingMano` stays in `app/games/schemas.py` for them to load.
- To study a partido against a person, use a bug report (`app/games/inspect.py`) or `pnpm lab human`.
