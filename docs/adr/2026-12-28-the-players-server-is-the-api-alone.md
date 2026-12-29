# The players' server is the API alone, in a project of its own

- **Status:** Accepted. Not set up yet: it needs its owner, and [the app's first release waits for it](2026-12-28-everyone-signs-in-before-the-first-game.md). The first release no longer waits for it: [The app starts with no server, no login and one purchase](2026-12-29-one-purchase-and-no-server.md)
- **Date:** 2026-12-28

## Context

[The website is private](2026-12-26-the-website-is-private.md), behind Vercel's login, and it is the developer build, with `/dev`.
The accounts need a server that the app of any player can reach, and Google Play asks for a public web page where an account can be deleted.
Today's database is shared with the previews and the tests of what is coming.

## Decision

- **A second Vercel project from this repository, with `backend/` as its root:** only the API, public, with its own Neon database and its own secrets.
- **It serves no site.** The page to delete an account is a plain HTML page of the API's, `/api/account/deletion`.
- **The app knows its address** from `frontend/src/lib/account/server.json`. Only the accounts go there: everything else is still offline.
- **It deploys with the site,** from the `production` branch.

## Options considered

- **Making today's project public.** What is being tried would be in sight, and players' accounts would be in the database that previews write to.
- **A public copy of the whole site.** It would publish games and switches that aren't released, only to have one page.
- **Another host for the API.** One more service to learn and pay for, for the same Python.

## Consequences

- There are two databases to migrate. Each project's production build migrates its own.
- The API of the online rooms is reachable there too, with the limits it was made with. Nothing in the app calls it until rooms are released.
- Vercel's free plan is for non-commercial use: from the first sale, this project needs the paid one.
- The firewall can't ask the app to prove it is a browser, as it does on the site, so the limits per address do more of the work.
