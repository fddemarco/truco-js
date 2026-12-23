# The games' music is written as scores in the repo and shipped as recorded files

- **Status:** Accepted
- **Date:** 2026-12-23
- **Pull request:** #130

## Context

Each game gets a playlist of three or four instrumental songs with its own character: some 45 now, and more with every game. The app is a public site in a public repository, so it redistributes whatever it plays. Music is also the heaviest thing it ships after the art, and phones have to play it beside a table that is already busy.

## Decision

- **The songs are our own.** Each is a score in text (chords, melodies, rhythm patterns), one file per game in `frontend/scripts/music/scores/`.
- **`pnpm music` plays the scores** with a synthesizer (`spessasynth_core`, Apache 2.0, a development dependency) and a bank of recorded instruments, MuseScore General (MIT), fetched once and pinned by its SHA-256. The bank isn't in the repository nor in the app.
- **The app ships the result as files**, committed in `frontend/static/audio/<game>/`: Ogg Opus at about 60 kbit/s, some 0.9 MB a song.
- **A game's playlist is a file of its own**, `src/lib/<game>/music.ts`, which the player finds by itself: there is no shared list.
- **A song is fetched when its turn comes.** The service worker never downloads the music when it installs or updates; it keeps each song once it has been heard.
- **Credits** are in `static/audio/LICENSES.md`. Music whose licence isn't clear doesn't get in.

## Options considered

- **Openly licensed recordings** (CC0 or CC BY libraries): real players, and a good way to replace a song later. But finding 45 that share a character by game and checking each licence is slow, CC BY needs a visible credit for each one, and many libraries mix in works whose licence isn't their uploader's to give.
- **Music from a generative service:** quick and good sounding, but it needs an account and its licence depends on the plan. A song made that way can still take the place of one of these: only its file changes.
- **Playing the scores in the browser:** a few KB a song, but the instruments weigh tens of MB and the phone would synthesize them while it draws the table. Ruled out.
- **Files on a storage service instead of in git:** a lighter repository, but another service, and songs that could go missing from an old version.
- **Scores in the repository, recorded files in the app** (chosen).

## Consequences

- A song is changed by editing its score and running `pnpm music <game>/<song>`; tests fail if a bar doesn't add up or a song isn't in its playlist.
- They sound like sampled instruments, not like a band in a room.
- The repository and each deploy grow by about 40 MB, and git keeps every version of a song that is recorded again: record only the ones that changed.
- iPhones play Ogg from iOS 18.4, as the app's earlier sounds already required. Older ones stay silent.
