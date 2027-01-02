---
paths:
  - "frontend/src/lib/achievements/**"
  - "frontend/src/lib/*/achievements.ts"
  - "frontend/src/lib/*/medals.ts"
  - "frontend/src/routes/[[]game]/achievements/**"
  - "frontend/scripts/play-achievements.ts"
  - "frontend/android/app/src/main/java/**"
  - "backend/app/games/stats.py"
---

# The achievements

Why they are like this: `docs/adr/2026-12-26-achievements-are-counted-on-the-phone.md`, and for how they look, `docs/ui-decisions/2026-12-26-achievements-are-one-page-of-equal-tiles.md`.
They are behind the `achievements` flag.

- A game has them if it has an `achievements.ts` (`GameAchievements`, `lib/achievements/levels.ts`): the `list`, and `deeds`, what a finished game adds to each. That is enough for its page, `routes/[game]/achievements`.
  A small game writes its list with `make.ts` and draws its medals with `glyph.ts`, and is `small`: few points in Google Play.
- An `id` never changes and is never used again: it is on players' phones and in Google Play.
- `list` is read by plain Node too: that file and its drawings import by relative path with `.ts`, and nothing of Svelte.
  Its texts can't have commas, because Google Play's file can't.
- `lib/achievements/award.ts`: `awardFor`, called by `TableShell` for every view, counts a finished game once. It leaves out games ended early, shared by several people on one device, or played with the champion's help.
  Then it announces the levels won: `notices.svelte.ts` is the queue, and `Unlocked.svelte`, in the root layout, shows them one by one at the top of the window. Whoever is signed in to Google Play Games gets Google's own instead, never both.
- Where there is a shop, a level's fósforos wait until the player collects them on the page (`collect`), once ever: `prizeOf` (`levels.ts`) says how much, and the purse keeps `achievement.<levelKey>` among its gifts.
  Until then the button to that page has a mark in the game's home (`isWaiting`).
- `lib/achievements/book.svelte.ts`: the counts, in `localStorage`, sealed like the purse because they pay fósforos.
- `lib/achievements/medal.ts`: a medal is an SVG made from its level's material and the achievement's `glyph`.
- Truco's groups: Trayectoria has six levels and Rivales four. A Hazaña is won once, in a partido to 30, and hardly ever happens by itself.
  What only the engine can see is a move logged in `GameSession.stats_log` with its own kind (`turno`, `farol_ganado`, the `FEATS`), so games saved before it still load.
- A one-player game calls `awardSolo` when it ends (bolita's session). A game with hints, a lesson, adds nothing.
- Google Play's file has only the games that `published.json` says are ready.
- A new bot in `PICKS` (`lib/bots/roster.ts`) changes the last level of Los conozco a todos: a test says so.
- `lib/achievements/play.ts`: Google Play Games, only in the user build of the app and once `play.json` has its ids. It never throws and never takes anything back.
  The steps in Play Console are in `docs/android.md`. The 2,000 points are for all the games.
