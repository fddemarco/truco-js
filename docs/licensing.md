# Whose Ignitro is, and what it is made with

How the code, the art and the name are protected, and how to add something that others made.
The license itself is [LICENSE](../LICENSE). This isn't legal advice.

## Ours

- **Everything here is "all rights reserved".** The repository is public, so anyone can read it, and GitHub's terms let its users view and fork it there. Nobody may use it for anything else.
- **The owner's name is Ignitro,** in two places that a test keeps equal: `COPYRIGHT` in `frontend/src/lib/app.ts`, and `LICENSE`.
  There is no company with that name yet. Until there is, the owner is the person who made it, and the filings below go in that person's own name. When there is one, the rights have to be assigned to it in writing.
- **The name and the logo** are protected by registering them as a trademark, not by the license. Don't write ® beside the name before it is registered.

## The filings (Argentina)

Done by the owner, outside the repository:

1. **The trademark, at INPI:** look for names like it first, then [apply](https://www.argentina.gob.ar/inpi/marcas/registrar-una-marca), in class 9 (apps) and 41 (online games). Before the app is in Google Play.
2. **The software, at DNDA:** copyright doesn't need it, but it is dated proof. [Unpublished software](https://www.argentina.gob.ar/registrar-la-autoria-de-un-software-inedito) before the launch.
   Ask DNDA first whether a public repository already counts as published.
3. **An IP lawyer:** how far copyright covers what was made with AI, and the assignment to a company. Keep the prompts, the sketches and the corrections: they show what a person did.

## What others made

Each thing's licence is written beside it, and the app shows them all at `/licenses`:

| What | Where its licence is |
| --- | --- |
| npm packages, fonts included | in each package; `frontend/scripts/licenses.mjs` collects them in every build |
| Music, sounds and voices | `frontend/static/audio/LICENSES.md` |
| The word game's dictionaries | `backend/app/palabras/words/LICENSES.md` |
| The rest: outlines, models, Android's libraries, Python | `frontend/licenses/` |

The server's Python packages aren't given to anyone, so they aren't in the app's list. psycopg is LGPL, which asks nothing of a program that only uses it on a server.

**To add something:**

- **It needs a licence that lets a closed, paid app ship it.** No GPL, AGPL or "non-commercial", and nothing without a clear origin.
- **Rules of a game:** anyone can use them, but not somebody's text. Read the sources, write the rules in our own words, and cite the sources in the reglamento ([why](adr/2026-12-27-trucos-rules-in-our-own-words.md)).
- **An npm package:** nothing to write. If the build or `licenses.test.ts` refuses its licence, read it. Add it to `ALLOWED` in `licenses.mjs` only if it asks for no more than a notice, or, like the MPL, only covers its own files. Otherwise look for another package.
- **Anything else:** a line in the file above that fits, in the same pull request.
- **Something made with AI:** say with what. Its maker's terms have to let a paid app use it, and nobody may be told that a person made it.
  The six first songs are Gemini's, says the owner. [Google's terms](https://policies.google.com/terms) (30 July 2026) claim no ownership and put no limit on selling an app with them. They don't promise that a song is unlike any other, nor that the law gives anyone a copyright over it, so others might copy it.
- **Don't change a package under the MPL** (Pyodide, the purchases plugin) without publishing the changed files. The Spanish word list is under it too: `tools/words/` is its source, and has to stay public while the app has the word game.

## Open

Checked on 2026-12-27. Delete each line once it is settled.

- **The origin of three sounds and the page's background isn't certain:** `card`, `shuffle` and `turn` in `frontend/static/audio/`, and `frontend/static/ui/pattern.webp`. The owner says that Claude made them for the app (2026-12-27).
  What the repository keeps doesn't show it: `import-art.mjs` cuts `card` out of "2 s of room noise around two snaps", which sounds like a recording, and the background comes from a painted `.jpg`. The originals were never committed.
- **The model that reads faces has no clear licence.** Google's page for it doesn't say one. The browser gets it from Google, so we don't give out copies, but find out before the camera goes in the Android app. MediaPipe's notice also says that it sends usage metrics to Google and that players have to agree to that.
