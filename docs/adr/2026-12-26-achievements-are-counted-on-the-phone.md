# Achievements are counted on the player's device, and Google Play is told

- **Status:** Accepted
- **Date:** 2026-12-26

## Context

Truco gets achievements: some with levels that add up over months, some for a feat that hardly ever happens.
They have to work on the website and in the phone's app, which has no server and no accounts, and also show in Google Play Games on Android.
Google Play Games has no levels: an achievement is won or it isn't, or counts up to one number. A game has 2,000 points to share among all of them, and each one gives at least 5.

## Decision

The count is kept on the device, like the purse (`frontend/src/lib/achievements/book.svelte.ts`), and grows once per finished game, from the last view of the table.
What the view didn't say (a good bluff, a signal in every hand) is logged by the engine in `app/games/stats.py` and comes in `player_stats`, so the browser never works it out from the animations.

Google Play Games is a copy that only goes out. Each level is an achievement of its own there (106 in all), and the app from Google Play tells it which ones the player has when it opens, when a game wins one and when their page is opened.
Nothing is read back from it to count.

Our own small Capacitor plugin (`PlayGamesPlugin.java`) talks to Google's library.

## Options considered

- **Google Play as the only record.** It would survive a new phone, but it needs a sign-in and a connection, and the website and any other phone would have nothing.
- **Counting on the server.** The app has none, and the website's games are deleted a while after they end.
- **Google Play's incremental achievements.** They show progress there, but they are counted by steps, can't be more than one number per achievement, and wouldn't fit the levels won by beating a stronger champion. The progress is on our own page.
- **One Google Play achievement for each of ours, given at its last level.** 27 instead of 106, but most players would never see one.
- **A plugin made by others.** Four calls don't justify trusting one more package with the player's Google account.

## Consequences

- Deleting the app or its data loses the counts, though not what Google Play already gave. Android's own backup usually brings them back.
- Someone who knows how can give themselves achievements. They are nobody else's business: there is no ranking.
- Once published in Google Play, an achievement can't be deleted or change its kind. An `id` in `lib/truco/achievements.ts` never changes.
- The 2,000 points are for all the games together: truco takes 1,560 of them, so another game's need fewer levels or fewer points.
- The app asks nobody to sign in while it has no ids (`play.json`) or the achievements are off for the app: Google's library isn't even started.
