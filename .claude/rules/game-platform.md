---
paths:
  - "backend/app/games/{platform,registry,create,entry,catalogue,table_schemas,characters,inspect}.py"
  - "backend/app/{models,signing,ratelimit}.py"
  - "backend/app/routers/games.py"
  - "backend/tests/{test_registry,test_platform,test_conditional_poll,test_ending,test_catalogue}.py"
---

# Games at the table, whatever the game

A game is a `TableGame` (`platform.py`) that fills its hooks. `registry.py` stores it, and an `ENTRY` in `app/games/<id>/entry.py` registers it (`docs/adding-a-game.md`).
Rooms are in `setup.md`, offline games in `offline.md`, truco's own table in `truco-session.md`.

## Stateless

- Nothing about a game lives in memory between requests, and nothing runs between them. Every route goes through `registry.run(game_id, fn, since)`: load, deal if `deal_at` has passed, call `fn`, save if something changed.
- **Saves are optimistic:** on a changed `revision` the whole request runs again on the fresh game, up to 3 times, then 409. So `fn` must be safe to run twice.
- A stamp of presence alone is saved without moving the revision, and never retried.
- Rows are pickles signed with `STATE_KEY`, unpickled only once the signature checks. A row that no longer loads is dropped (404): keep old pickles loading, with defaults for new fields.
- Swept as a game is created: idle for 6 hours, finished for 1, or an online table whose seats didn't fill in 5 minutes (404 `lobby_expired`).

## Polls

- Clients poll every 2 s (chancho every 1 s) with `If-None-Match`. While nothing changed, `registry.peek` answers 304 from two columns: `view_rev`, which every visible change bumps, and `wake_at`, when the view changes by the clock.
- **A view that can change by the clock in a new way must add that moment to `wake_at`.**
- Answers are `no-store`: otherwise the browser revalidates by itself, and the seat never counts as seen.

## Steps and views

- Every move or deal closes a `Step`: its events, and each human seat's view right after it. Clients animate those views, and never rebuild state from events.
- A view carries the steps after the request's `since`. Steps older than the previous hand's deal are deleted.

## Time and people

- The table deals by itself at `deal_at`. In a test: `registry.run(id, lambda g: g.tick(g.deal_at))`, or patch `registry.now_ms`.
- A person is online if seen in the last 20 s. `X-Other-Seats` stamps the other seats on the same device.
- One who left (`leave`) or isn't online has 30 s to come back while another person is at the table (`forfeit_at`), and then loses.
- `ended` says how a game stopped early (`forfeit`, `away`, `host`; ADR 0007). An ended game counts as `finished` and refuses moves. `_side` says who plays together, and `_playing` who is still in.
- The host can free a person's seat (`reset_seat`): its token stops working, and the seat can be joined again.
- Bots play right after each move. A bot that raises is logged (`game.bot_failed`) and its first legal move is played, so it never stalls the table.

## Limits (ADR 0002)

- Creating games, training records and logs are limited per address (`LIMITS`).
- An address may have 3 games open (unfinished, and saved in the last 10 minutes; else 429). The site holds 500 unfinished games (else 503).
