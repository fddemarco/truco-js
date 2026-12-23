# 0021. The app is called Ignitro; its insides keep the name truco

- **Status:** Accepted
- **Date:** 2026-12-23
- **Pull request:** #123

## Context

The app was called Truco when truco was all it had. It now has 15 games, and truco is one of them, so the same word named the whole and a part: the browser's tab, the installed app and the logo said Truco on a dominó table.

The new name is Ignitro, an invented word: ignition and nitro, for the matches the hub is laid out with, with the end of "truco" in it. No trademark or domain search has been done yet.

The old name is also inside the app, where nobody reads it and other things depend on it: the keys players' browsers keep their settings and games under, the service worker's caches, the debug report's `kind`, the `window.__truco…` globals, `backend/app/truco/` (saved games are pickled by module path), the repository and the web address.

## Decision

- **Ignitro is the name players see for the app:** the hub's title, the tab, the logo, the installed app, a shared link's preview, the API's docs and the README. In the code it is `APP_NAME` (`frontend/src/lib/app.ts`). The manifest and `app.html` can't import it, so `app.test.ts` checks that they agree.
- **Truco is the name of the game,** and only of the game.
- **Identifiers don't change.** Storage keys, caches, the report's `kind`, module paths, the repository and the address stay `truco`. The manifest's `id` stays `/`, so an app already installed is the same app with a new name.

## Options considered

- **Keep Truco for everything:** nothing to do, but it hides 14 games, and it is a common word nobody can own or find.
- **Rename the identifiers too:** one name everywhere, at the price of migrating what each browser has stored and the saved games' module paths. A mistake there loses players' settings or games, for a change no player would see.
- **Rename what is seen, keep what is stored** (chosen).

## Consequences

- Another change of name is one constant, the metadata its test points at, and the logo (`pnpm gen-cards`), as long as the matches have its letters (`lib/hub/matches.ts`).
- Whoever reads the code finds `truco` meaning both the game and, in old identifiers, the app. New identifiers for the whole app shouldn't add to that.
- An installed app takes the new name when its browser next reads the manifest. Some phones keep the old one until it is installed again.
- A trademark or a domain already taken could still force another name, so both should be checked before the name is advertised.
