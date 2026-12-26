# One code base with two builds, and a flag for every feature

- **Status:** Accepted. Where the flags' values are, and how they change, is superseded by [/dev publishes with a pull request](2026-12-26-dev-publishes-with-a-pull-request.md)
- **Date:** 2026-12-24

## Context

Ignitro is getting an app for phones that has less than the website (truco only, nothing online) and something the website doesn't have (a shop).
Whoever makes it needs to see and try everything on the website, before it reaches the players of the app.
The website is open to anyone, without accounts, so it can't tell its owner from a visitor.

## Decision

There is one code base and two builds, chosen when it is built (`VITE_BUILD`).

- The **developer build** has every feature: the website, `pnpm dev`, and an app for phones made with `pnpm build:app --developer`. Each feature is behind a flag of `frontend/src/lib/flags.ts`, which says whether the site's visitors and the app's players have it. `/dev` changes the flags in one browser only, one by one or all at once ("Como la app").
- The **user build** (`pnpm build:app`, what goes to Google Play) takes the app's column of that file. What is stored on the phone can't change it, and `/dev` isn't there.

The flags are read once, as the app starts: `/dev` starts it again after a change.
Which games the app has is in each game's own entry (`inApp`: `"ready"` or `"soon"`), so no list of games is shared.

## Options considered

- **Two repositories or two frontends.** Each fix would be made twice, and the games' engines, art and tables are the same.
- **Flags from a server** (LaunchDarkly, a table of our own). They could change without a new version, but the app has no server and must open without a connection.
- **A secret link or a password for the developer's features.** The website has no accounts, and nothing behind the flags is secret: what a visitor finds at `/dev` changes only their own browser, and its purchases are pretend.
- **Everything on for the site's visitors.** They would see a shop whose purchases are pretend. One line per flag turns it on when it is time.

## Consequences

- A feature reaches the app's players by changing its `app` to true and releasing a version; going back is another version.
- A new feature needs its flag, and code that works with it on and off. Flags that no longer differ should be removed.
- The user build still carries some code that its flags turn off. Its files (other games' art and music, the voice and camera models) are taken out when it is built.
- The developer build of the app for phones is another app (`app.ignitro.dev`), so both fit on one phone.
