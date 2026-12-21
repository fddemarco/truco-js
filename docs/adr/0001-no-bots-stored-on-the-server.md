# 0001. No bots are stored on the server

- **Status:** Accepted
- **Date:** 2026-12-21
- **Pull request:** #80

## Context

Anyone could save a configured bot (`POST /api/bots`) into the database, under a unique name, with a token to change or delete it. Saved bots never expired, and the only limit was 30 creations per address every 10 minutes. With the app about to open to the public, that was an unbounded table anyone could fill. Neon's free plan has 1 GB of storage, and writes fail once it's full.

## Decision

The server stores no bots. A bot seat plays one of the server's fixed presets (`bot_preset`), or it is a client bot played by the host's browser (the rated roster, or the team bot builder, which keeps its bots in the browser for 30 days). Migration 0004 drops the `botconfig` table and its rows.

## Options considered

- **Keep saved bots, with a per-address cap and an expiry:** this keeps a feature few people used, at the cost of more limits to maintain.
- **Remove them** (chosen): presets and browser bots already cover the need, and nothing a stranger sends is kept anymore except running games and training records.

## Consequences

- The saved bots in production are deleted when this deploys.
- Running games are unaffected, because each seat stores its own settings.
- A custom server bot would now need a new preset in code.
