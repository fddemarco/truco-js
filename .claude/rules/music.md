---
paths:
  - "frontend/scripts/music/**"
  - "frontend/src/lib/*/music.ts"
  - "frontend/src/lib/audio.svelte.ts"
  - "frontend/src/lib/songs.ts"
  - "frontend/src/lib/components/PlaylistSettings.svelte"
  - "frontend/static/audio/**"
  - "tools/sounds/**"
---

# Music

- **A game's songs** are listed in `frontend/src/lib/<game>/music.ts` (`export default`, a `GameMusic`), found by `songs.ts` with a glob: there is no list to add them to.
  It has its default `playlist` and 3 or more `songs` (truco has 14), each with its `title`, its `category` and its `file`; at least one is in the default playlist (`audio.test.ts`).
- **The styles** (`CATEGORIES` in `songs.ts`: tango, folklore, jazz...) are the playlists, and every song is in one, by how it sounds and not by its game.
  A game's playlist plays in its whole section and at its table, from a song written for it; two games with the same one share it without a cut.
- **A title is a song's name**, in Spanish and in English (`{ es, en }`), in the manner of Bloons TD 6's (Sunset Samba, Fiesta Flamenco): a rhythm, a place or a mood, with some play on sounds (Tarantella turbulenta, Swing sinvergüenza).
  Never a move or a term of the game (Vale cuatro), nor a number. The files and the scores keep the names they were born with: nobody sees them.
- **The songs are scores** (ADR `2026-12-23-music-is-written-as-scores.md`): `frontend/scripts/music/scores/<game>.ts`, a band and sections, in the notation explained at the top of `score.ts`.
  `band.ts` has the instruments, `theory.ts` chords and voicings, `perform.ts` how a score is played (swing, strums, breathing, small delays), `render.ts` the recording and its levels.
- **To add or change one:** edit the score, `cd frontend && pnpm music --check` (bars that don't add up are errors; a `!` is a long note that rubs against its chord, sometimes on purpose), then `pnpm music <game>/<song>` (needs ffmpeg, about 10 s a song).
  Record only what changed: every version stays in git.
- **The story's pieces** (`scores/story.ts`) aren't songs of any playlist: they go round under its comics (`scoreScene`, `.claude/rules/story.md`).
  Each one crosses with its own next round before the silence at its end (`ROUND_S` in `audio.svelte.ts`, `TAIL` in `render.ts`: change them together).
- **The effects** (`card`, `shuffle`, the story's `rain`, `letter` and curtain) are sums of noise and sines: `uv run tools/sounds/effects.py [name...]`.
- Instrumental only, original or with a licence that lets us redistribute it: say where it comes from in `static/audio/LICENSES.md`.
- One `<audio>` element plays all the songs; a song is fetched when its turn comes and never precached by the service worker (`/audio/` is left out). Keep it so: the tables have no time to spare on a phone.
- **The playlist tab** (Settings, `PlaylistSettings.svelte`) is a jukebox: each game's playlist, or one for the whole app, or everything at random, with play, skip, shuffle and repeat, and a tick per song.
  The profile's `playlist` keeps the songs that are off, never those that are on, so a new song is on for everyone; `pick` is the playlist chosen for the whole app, null while each game has its own.
  `audio.svelte.ts` is the only one that plays: `playSong`, `playPlaylist`, `playAtRandom`, `skipSong`, `togglePlaying`, `chooseSongs`, and `nowPlaying` to draw.
