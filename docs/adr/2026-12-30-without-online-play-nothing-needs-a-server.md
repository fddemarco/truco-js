# Without online play, nothing needs a server

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

[The website is private](2026-12-26-the-website-is-private.md) and [the players' app has no server](2026-12-29-one-purchase-and-no-server.md). Every game can be played on one device, in the browser.
Still, each release deployed the API and migrated a Neon database, for online games that nobody plays, accounts that are off, and a table of win rates that no screen, bot or experiment read.

## Decision

- **One flag, `online`, governs all that needs the server:** rooms, online games, the browser's logs and the accounts, whose own flag now needs it (`needs`, in `lib/flags.ts`). It is off for everyone.
- **What is off isn't in the site's build either.** The stand-ins that the players' app had (`frontend/scripts/left-out.ts`) now apply to `pnpm build` too, by the site's column of `published.json`. `pnpm dev` and the developers' app keep everything.
- **The API isn't deployed while the flag is off:** `vercel.json` has only the frontend. A test fails if the flag and `vercel.json` disagree.
- **The code stays in the repository, with its tests.** `docs/deployment.md`, section 9, says how to turn it on.
- **The win rates are deleted:** the experiment, its route and its table (migration 0008).

## Options considered

- **Only turning the flag off.** The API and the database would go on being deployed and migrated, for nobody.
- **Deleting the online code.** It is built and tested, and may be needed.
- **A `vercel.ts` that reads the flag.** One switch would do it all, but the rule that only `production` deploys would depend on a file that has to run first.

## Consequences

- The site needs no Neon project, `DATABASE_URL` or `STATE_KEY`. What is in Neon stays there until its owner deletes it.
- `/dev` on the site can publish online play, but not try it: for that, `make dev`.
- The site's logs stay in the browser, as the app's do. The bug report still has them.
- The app can't have accounts without `online` any more, so [their public server](2026-12-28-the-players-server-is-the-api-alone.md) will have to answer the rooms as well, or the flags be told apart again.
- The engines, `app/games/` and the API's types are still used: offline games run the same Python in the browser.
