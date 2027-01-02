# The player's matchsticks and things stay on the phone

- **Status:** Accepted. That the purse isn't signed is superseded by [The purse is sealed on the phone until a server keeps it](2026-12-28-the-purse-is-sealed-until-a-server-keeps-it.md). Where there are accounts, superseded by [Players can sign in with Google](2026-12-28-players-sign-in-with-google-and-the-server-keeps-their-matchsticks.md)
- **Date:** 2026-12-24

## Context

The app's shop needs to keep how many matchsticks a player has, what they bought with them and what they use.
The app has no server and no accounts.

## Decision

The purse is in the app's own storage (`localStorage`, `frontend/src/lib/shop/purse.svelte.ts`).
What was bought with money isn't trusted to it: Google Play is asked each time the app opens, and its answer replaces what was kept. If it doesn't answer, nothing changes.

## Options considered

- **Accounts and a server.** The purse would follow the player from phone to phone and couldn't be edited, but it needs a login, a database per player and hosting, for an app that otherwise needs none.
- **Google Play Games' saved games.** It would follow the player without a server of ours, but it is another sign-in and only for Android. It can be added later over the same purse.
- **Signing the purse.** The key would be in the app, so it would stop nobody who tries.

## Consequences

- Deleting the app or its data loses the matchsticks and what they bought. Android's own backup usually brings them back on a new phone, but nothing promises it. What was bought with money always comes back.
- Someone who knows how can give themselves matchsticks. They only buy looks for their own phone, so nobody else is hurt.
- Before online play shows what a player bought to others, this has to be decided again.
