---
paths:
  - "frontend/src/lib/story/**"
  - "frontend/src/routes/truco/story/**"
  - "tools/story/**"
  - "frontend/static/comics/**"
---

# Truco's story mode

What it is and its rules: `docs/story-mode.md`.
The script of its comics, drawing by drawing: `docs/story-script.md`. How to ask an image model for them: `docs/story-prompts.md`.
Novice's own story isn't made yet: its plan is `docs/novice-story.md`, its songs `docs/novice-songs.md`, its script `docs/novice-script.md`, and how it looks `docs/novice-look.md`.
Why the progress is on the device: `docs/adr/2026-12-27-story-progress-stays-on-the-device.md`.
It is behind the `story` flag (on in the app, off on the site), and `/dev` starts it at any league.

- `lib/story/tiers.ts`: the leagues (`TIERS`): rivals in the order the player meets them, each with its bot (a key of `botSpec`, `lib/bots/roster.ts`: `~50` is a level, `lib/bots/levels.ts`), its version of truco. `legs` is how many times everyone plays everyone, `versions` what the World draws each match's from (`versionFor`), and only a league with a `series` has a champion (`championOf`).
  A tier's `id` is stored on players' devices: it never changes.
  A league as this player finds it is `tierOf(id)` (`story.svelte.ts`), where the first rival is the pupil they are not. What the player wears is `look()`, and who they can be is `heroes()`: only Rookie without the `noviceStory` flag.
- The story's own avatars are `STORY_CAST` (`lib/avatar/storyCast.ts`), the same ids as the backend's `Character` (`app/games/characters.py`), where only the ones in `FREE` are given at random. Their art comes in with `pnpm import-art --only avatars/<id>`.
  A look of someone else (`novice_neighborhood`) is its own id: `wearerOf` says whose it is and `clothesOf` which ones they have (`lib/avatar/avatar.ts`). Two looks of one avatar never sit at a table.
- `lib/story/prizes.ts` says what each league and the World's series give, and `isWon` (`story.svelte.ts`) whether this player has it. `Prizes` shows them on the league's page, and `CharacterPicker` locks the rest. The lock is only there: the API takes any id (`docs/adr/2026-12-27-avatars-are-won-on-the-device.md`).
- `lib/story/opens.ts` says which bots of Match local are open (`keeperOf`), from the rivals of `TIERS` and `bested` in what is kept, and whether Match local is (`localIsOpen`). A new bot in `PICKS` whose style no rival has needs its place in `EXTRA`.
  With partners a rival can be any `team:<key>` or `team:<key>~<level>` (`TEAM_NETS`, `lib/bots/teamCatalog.ts`). `field.ts` still plays one against one only.
  `first.ts` is the story on truco's home.
- `lib/story/league.ts`: the rules, pure: `rounds`, `due` (the matches between rivals to play by now), `standings`, `nextFor` (what the player has ahead), tie-breaks, `versionFor`, `parseLeague`. Team 0 is the player.
  A league keeps the `legs` and `bestOf` it began with, so changing a tier's leaves the ones halfway as they were: read them from the league, not from the tier.
- `lib/story/field.ts`: plays what is due with the rivals' bots. It brings the bots' weights, so import it only when needed (`await import`).
- `lib/story/story.svelte.ts`: what is kept (`localStorage` `story`) and every change to it. Whatever is read back is checked: a new field needs its place in `parseStory`.
  It has the waits too (`waitLeft`, `skipWait`): the minutes are each tier's `trip` and `rest`, and there are none with the shop's flag off (`docs/adr/2026-12-27-waits-are-skipped-with-matchsticks-never-money.md`).
- `StoryPage` is the screen: `StoryMap`, which stays while the league changes so that it can zoom, and `LeaguePage`, which is another one for each league.
  Nothing of it is rendered while a comic or `Invitation` is due (`comicDue`, `invitationDue`), so that the map isn't seen between them, and it is covered while Rock's table is dealt.
- `lib/story/Invitation.svelte`: Rock invites the player to the first league. Saying yes starts it, and `declined` remembers a no.
- `lib/story/journey.ts`: the points of the maps, where the player is on the road, and the zoom.
  `places.json` and `static/ui/story/*.svg` are written by `uv run tools/story/maps.py`: change the script, never them. A new rival needs a place there and in `tiers.ts`, except in a league played in one town (`TOWNS`, and `trip: 0`).
- `lib/story/match.ts`: deals a match (`createTable`), and `tell` listens to truco's table (`TrucoPage`) for its end. Only the game in `story().table` counts, once.
- `lib/story/tells.ts`: the signals that slip from a rival (`tells` of a tier, or of a `Rival`), pure, and `tells.svelte.ts` when they are seen: it holds the rival's bot (`holds` of `gameSession`) and has Rock's `mirrors`.
  Any other table has them too, for a bot alone against the player (`tellsAt`), one against one or in a duel.
  They never reach the engine: `GameTable` draws them with `face`, and tells the player's with `onFace`.
  After changing what a signal shows or `GOOD_TALLY`, `tells.test.ts` says what `CAN_SHOW` should be.
- A table that belongs to something else goes back there with `TableShell`'s `back`; the shared kit knows nothing about the story.
- The last match is a `Kind` of its own (`final`), against `ROCK` (`tiers.ts`), who isn't a rival of any league: ask `rivalOf` who is across the table.
  Its prize is `SECRET` (`prizes.ts`): never name it anywhere the player sees before `story().final`.
- `lib/story/comics/`: `Comic` plays a list of shots (`opening.ts`, `teacher.ts`), one picture at a time. To add one: its shots in a file of its own, an entry in `COMICS` and in `DRAWN` (`comics.ts`), its pictures in `static/comics/<comic>/<shot>.webp`, its lines (`says`) and an `alt` for each shot in the messages, its `music`, and which league it opens in `OPENS` (`story.svelte.ts`), where a league's comics are seen one after the other (`truth`, chapter 5, and `equals`, chapter 6, open none: they are `BEFORE_FINAL` and `AFTER_FINAL`).
  `ARRIVALS` (`story.svelte.ts`) has the comics seen on arriving at each rival of a league, in the rivals' order: the National's regions. They come in the middle of a league, so they can't say how it goes.
  A comic's id is stored on players' devices: it never changes.
  Lines go in the box; `words`, over the picture, are only for a call, a laugh or a score. Their places were set by eye: look at them again after changing one, in both languages, on a wide screen and on a phone. A line has room for three rows on a phone.
  `CHAPTERS` (`comics.ts`) says which chapter a comic is and whether the curtain (`Curtain`) opens and closes on it: chapter 1 is two comics with the lesson in between, so it opens on `opening` and closes on `teacher`; chapter 3 opens on `country` and closes on `ushuaia`. A chapter's title is `truco.comic.chapter.<n>`, and the last one ends the story.
  The curtain's ending is timed to its music (`curtain`, and `finale` for the last): change `CHAN_MS` with the score.
  Its music is `scripts/music/scores/story.ts` (`pnpm music story/<name>`), played by `scoreScene` (`audio.svelte.ts`) in the place of the playlist. The rain, the blip and the curtain are `tools/sounds/effects.py`.
- `lib/story/lesson/`: the match where Rock teaches, between `opening` and `teacher`. The cards and how he plays them are in `lib/bots/rockLesson.ts`, what is said and when in `lines.ts`, and `Lesson` holds the table while he speaks (`holds` and `holdsDeal` of `gameSession`).
  `story().lesson` is its table and `taught` says that it is over; `lessonDue` and `comicDue` say what comes next.
  After changing a card, a button or one of his rules, run `rockLesson.test.ts`: it plays every choice, and he must always get to match point.
  `SpeechBox` is the dialog box, the same here and in the comics.
- `lib/story/talk.svelte.ts`: what is said line by line, where a line can be a question (`Quiz`) that takes one answer. `TalkBox` draws it, at Rock's table, in the comics and in `ClassScene`.
- `lib/story/classes.ts`: Rock's class for each league. A shot with `teaches` stops for it (`asks`: only for some of its questions), and `classDue` shows it before a league whose comics have none for this player.
  The first class is the questions of the lesson, so each has to make sense without its hand. `classes.test.ts` checks the answers against the rules: a change in a rival's version can make one wrong.
  A question never asks to count a tally.
- `lib/story/Practice.svelte`: the open classes and the match that counts for nothing (`practiceFor`, `match.ts`).
- Its texts are in `lib/truco/messages.ts`. In English, truco's words are marked: `**envido**` for what is sung or answered, `*hand*` for the rest (`marks.ts`, [why](../../docs/ui-decisions/2027-01-01-truco-words-stand-out-in-the-english-story.md)), and only where `SpeechBox`, `TalkBox` or `RockSays` draws them. What Rock says of a league is in the words of the story, never in those of a setting (`docs/ui-decisions/2026-12-30-rock-explains-each-league.md`). The player's character never speaks, and nothing says whether it is Rookie or Novice.
