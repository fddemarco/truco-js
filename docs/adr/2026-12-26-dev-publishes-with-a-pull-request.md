# /dev publishes with a pull request

- **Status:** Accepted, but for who opens the pull request: superseded by [Publishing is a paste on GitHub](2026-12-26-publishing-is-a-paste-on-github.md)
- **Date:** 2026-12-26

## Context

`/dev` could switch features in one browser, but what the site's visitors and the app's players get was written in the code: in `flags.ts`, and in each game's `entry.ts`.
Whoever makes the app wants to try a combination there and then make it the real one, and to have it kept.
The app for phones is built with its features, and has no server to ask.

## Decision

- What each build has is data: `frontend/src/lib/published.json`, with a value per feature for the site and for the app, the games the app has or announces, and how long each event of a game is shown, where that isn't what the game comes with. The code says what each flag is, and why the app can't have it, if it can't.
- A feature or a game can be **deprecated**: nobody has it, on the site either, and it stays in the file until its code is deleted.
- `/dev` keeps a draft in the browser with only what is different, and shows the site with it, as the site or as the app.
- **Publicar** opens a pull request that changes that file. It takes effect like any other change: merged, and released with a version tag.
- The pull request is made by the person, signed in with a GitHub App. GitHub decides who may, so the site has no administrators or passwords of its own. The backend only swaps GitHub's code for a token, which needs the app's secret, and keeps nothing. The browser uses the token once and forgets it.
- The Android release builds the `production` branch, so the app is made of what the site runs.

## Options considered

- **GitHub's feature flags:** there are none. Its Actions variables are settings for workflows, without history or review.
- **Vercel Flags:** made to change a running site. The app would still need its own way, and it doesn't know which games' files to leave out.
- **A table in our database:** a change would be instant, but the same commit could make different apps, nothing would test the combination, and a build would need the site.
- **A GitHub token kept in Vercel, behind a password:** it can write to the repository for whoever gets past the password, and every change would be the token's and not a person's.
- **SAML:** it needs GitHub Enterprise.

## Consequences

- Each combination passes the checks and builds its APK before it is merged, and has its history.
- Turning something off takes a release, and a new version in Google Play for those who already have the app.
- The draft is of one browser. After the release that has it, it is empty by itself.
- The times are the same for the site and the app. The server's wait before some games deal is written apart, in Python, so a time made much longer takes from the pause to read the points.
- Two pull requests open at once conflict in the file if they change neighbouring lines. Publishing again starts from what `main` has.
- `published.json` lists games, but adding a game doesn't touch it: one that isn't there isn't in the app.
- The GitHub App has to be created once, and its secret kept in Vercel. Without it `/dev` previews and can't publish.
