---
paths:
  - "frontend/src/lib/story/**"
  - "frontend/src/routes/truco/story/**"
  - "tools/story/**"
---

# Truco's story mode

What it is and its rules: `docs/story-mode.md`.
Why the progress is on the device: `docs/adr/2026-12-27-story-progress-stays-on-the-device.md`.
It is behind the `story` flag, and `/dev` starts it at any league.

- `lib/story/tiers.ts`: the leagues (`TIERS`): rivals in the order the player meets them, the champion last, each with its bot (a key of `botSpec`, `lib/bots/roster.ts`: `~15` is 15% of moves at random), its version of truco and the series.
  A tier's `id` is stored on players' devices: it never changes.
  A league as this player finds it is `tierOf(id)` (`story.svelte.ts`), where the first rival is the pupil they are not. What the player wears is `look()`.
- The story's own avatars are `STORY_CAST` (`lib/avatar/storyCast.ts`), the same ids as the backend's `Character` (`app/games/characters.py`), where only the ones in `FREE` are given at random. Their art comes in with `pnpm import-art --only avatars/<id>`.
  A look of someone else (`novata_barrial`) is its own id: `wearerOf` says whose it is and `clothesOf` which ones they have (`lib/avatar/avatar.ts`). Two looks of one avatar never sit at a table.
- `lib/story/prizes.ts` says what each league and series gives, and `isWon` (`story.svelte.ts`) whether this player has it. `Prizes` shows them on the league's page, and `CharacterPicker` locks the rest. The lock is only there: the API takes any id (`docs/adr/2026-12-27-avatars-are-won-on-the-device.md`).
- `lib/story/league.ts`: the rules, pure: `rounds`, `due` (the matches between rivals to play by now), `standings`, `nextFor` (what the player has ahead), tie-breaks, `parseLeague`. Team 0 is the player.
- `lib/story/field.ts`: plays what is due with the rivals' bots. It brings the bots' weights, so import it only when needed (`await import`).
- `lib/story/story.svelte.ts`: what is kept (`localStorage` `story`) and every change to it. Whatever is read back is checked: a new field needs its place in `parseStory`.
  It has the waits too (`waitLeft`, `skipWait`): the minutes are each tier's `trip` and `rest`, and there are none with the shop's flag off (`docs/adr/2026-12-27-waits-are-skipped-with-fosforos-never-money.md`).
- `StoryPage` is the screen: `StoryMap`, which stays while the league changes so that it can zoom, and `LeaguePage`, which is another one for each league.
- `lib/story/journey.ts`: the points of the maps, where the player is on the road, and the zoom.
  `places.json` and `static/ui/story/*.svg` are written by `uv run tools/story/maps.py`: change the script, never them. A new rival needs a place there and in `tiers.ts`.
- `lib/story/partido.ts`: deals a partido (`createTable`), and `tell` listens to truco's table (`TrucoPage`) for its end. Only the game in `story().table` counts, once.
- A table that belongs to something else goes back there with `TableShell`'s `back`; the shared kit knows nothing about the story.
- The last partido is a `Kind` of its own (`final`), against `ROCA` (`tiers.ts`), who isn't a rival of any league: ask `rivalOf` who is across the table.
  Its prize is `SECRET` (`prizes.ts`): never name it anywhere the player sees before `story().final`.
- The comics: `tools/art/comic.py` draws them (`tools/art/comics/<comic>.py`, a function for each drawing; `people.py` puts an avatar in one with the eyes and the mouth asked for) into `assets/work/comics/`, and writes `lib/story/comics/layout.json`. Then `cd frontend && pnpm import-art --only comics`.
  What is said and where each balloon goes is in `lib/story/comics/comics.ts`, in units of the page (900 x 1600), and the words in the messages (`truco.comic.<comic>.<text>`), with the line breaks that shape the balloon.
  A drawing without words that tells something needs its `.alt` (`SILENT`).
  Keep it to a few words in each balloon, in both languages, and keep Roca's lines on the league's page to two sentences.
- Its texts are in `lib/truco/messages.ts`. The player's character never speaks, and nothing says whether it is Novato or Novata.
