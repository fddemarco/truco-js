# 0012. One room for every game, with each game's options told apart by name

- **Status:** Accepted
- **Date:** 2026-12-22
- **Pull request:** #96

## Context

Rooms (0011) only made truco games. Escoba, chinchón and chancho va still created an online game whole, with a lobby where people picked a seat, so the app had two ways to invite someone and every improvement to the room missed three games. The games differ in how many play, whether there are teams, their options and their bots, and more games are coming.

## Decision

- **There is one `Room`** (`app/games/room.py`), with the same routes and the same view for every game. What it needs to know of a game is a `RoomGame` (`app/games/room_games.py`): how many places its options make, whether they are two teams, and the create request the room turns into.
- **A room's options are the game's own model, told apart by its `game` field** (`RoomOptions`, a discriminated union). `game` is required, and a room keeps the game it was made for.
- **The table is built from a create request, by the same function** that `POST /api/<game>` and offline games use (`app/games/create.py`), so a room can't start what the game's own route would refuse. Options and bots are checked by building a table and throwing it away.
- **The browser mirrors it:** one room screen and one Partida local, and a `SetupGame` per game that lists its options, sizes and bots.

## Options considered

- **A room class and routes per game:** each could be simpler, but the people, places, host, deadline and rematch would be written four times, and drift.
- **Free-form options (a JSON object) checked only when the game starts:** no union to extend, but a wrong option shows up at the last moment, and the generated TypeScript types say nothing.
- **Wrapping the options (`{"game": ..., "options": {...}}`):** the same information with one more level, and the per-game models already differ by a constant field.
- **One room, with a tagged union of each game's options** (chosen).

## Consequences

- A new game gets rooms, rematches and both setup screens from one `RoomGame`, one options model and one `SetupGame`.
- `options` without `game` is refused with 422. Rooms open during the deploy are truco's and go on working.
- `RoomBot` has the fields of every game's bots (`bot_preset` for truco, `level` for the others). Each game reads its own.
- Several people at one device can't be in a room. That was already so for truco, and Partida local covers it.
- `POST /api/escoba`, `/api/chinchon` and `/api/chancho` stay: offline games, lessons and scripts use them.
