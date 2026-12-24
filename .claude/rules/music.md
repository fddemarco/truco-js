---
paths:
  - "frontend/scripts/music/**"
  - "frontend/src/lib/*/music.ts"
  - "frontend/src/lib/audio.svelte.ts"
  - "frontend/static/audio/**"
---

# Music

- **A game's songs** are listed in `frontend/src/lib/<game>/music.ts` (`export default`, 3 or more paths; truco has 14), found by `audio.svelte.ts` with a glob: there is no list to add it to.
  They play in the game's whole section and at its table; a game without the file keeps the music that was playing.
- **The songs are scores** (ADR `2026-12-23-music-is-written-as-scores.md`): `frontend/scripts/music/scores/<game>.ts`, a band and sections, in the notation explained at the top of `score.ts`.
  `band.ts` has the instruments, `theory.ts` chords and voicings, `perform.ts` how a score is played (swing, strums, breathing, small delays), `render.ts` the recording and its levels.
- **To add or change one:** edit the score, `cd frontend && pnpm music --check` (bars that don't add up are errors; a `!` is a long note that rubs against its chord, sometimes on purpose), then `pnpm music <game>/<song>` (needs ffmpeg, about 10 s a song).
  Record only what changed: every version stays in git.
- Instrumental only, original or with a licence that lets us redistribute it: say where it comes from in `static/audio/LICENSES.md`.
- One `<audio>` element plays everything; a song is fetched when its turn comes and never precached by the service worker (`/audio/` is left out). Keep it so: the tables have no time to spare on a phone.
