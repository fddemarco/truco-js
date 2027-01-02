# The app is packed smaller than the site, as it is built

- **Status:** Accepted; its engine in one file is superseded in the players' app by [truco's table is in TypeScript](2027-01-02-trucos-table-is-in-typescript.md)
- **Date:** 2027-01-01

## Context

The app for Android carried 110 MB of web files for one game: 28 MB of music, 21 MB of engine, 21 MB of avatars, 16 MB of comics, 10 MB of code and 6 MB of cards.
Much of it was of games that it doesn't open, and the rest was made for the site, which fetches each file only when it is needed.
The goal is 10 MB.

## Decision

The app's build makes its own copy of everything smaller (`frontend/scripts/shrink-app.mjs`). The site, `static/` and the sources in `assets/` don't change.

- **Nothing of the games that it can't open:** neither pages, code, Python, dictionaries nor pictures (`scripts/left-out.ts`), by `published.json` as always.
- **Pictures in AVIF**, at the size that a phone shows, with their old name.
- **A signal is only the part of the face that changes**, drawn over the neutral one.
- **Music and sounds in Opus** at 24 and 32 kbit/s.
- **The engine in one zstd file**, with a snapshot of the app's games alone and without docstrings or `assert`. `fzstd` opens it in the worker.
- **R8** shrinks the native code and shortens its names, in the debug build too, so that the emulator tries what players get.
- **The build fails above a limit** (`LIMIT`, `scripts/build-app.mjs`).

That leaves 28 MB of web files: 10 of music, 7 of engine, 3 each of comics and avatars, 2 of stickers, 2 of code and 1 of the rest.

## Options considered

- **PNG with a palette:** measured on the avatars, twice as heavy as the WebP that there was, and more than five times the AVIF.
- **A JavaScript obfuscator:** it makes the code bigger. Vite already shortens its names.
- **Brotli or xz for the engine:** up to 9% smaller than zstd, but their decoders are heavier or slower on a phone.
- **No snapshot:** 3 MB less, and several seconds more to start on a phone.
- **Music and comics that Google Play brings after the install** (Play Asset Delivery): 13 MB less, but the app wouldn't have everything from the first moment. Everything stays in the app.
- **Smaller files committed in git:** every picture twice in the repository, and two to keep equal.

## Consequences

- The release APK is 30 MB, and the goal of 10 MB isn't met: compressing can't reach it, because the music and the engine alone are 17.
- Truco's engine in TypeScript, in place of Python, would save 7 MB more. It is a decision of its own, not taken.
- The engine takes about 0.1 s more to start on a computer.
- The build takes a minute more, and needs ffmpeg.
- A picture's name doesn't say its format in the app. The stickers stay WebP, which is all that WhatsApp takes.
- Whatever shows a signal has to put the neutral face behind it (`behind`, `lib/avatar/face.ts`).
- `assert` does nothing in the app's Python: never use it for something that the game needs.
