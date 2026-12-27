# All rights reserved, and every licence we ship is checked

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

The repository is public and had no license. By default that already means nobody may reuse it, but nothing said so, nor whose it is.
Ignitro is about to be published in Google Play, with things for sale, and its owner wants the software and the brand protected.

The app also ships what others made: 26 npm packages, fonts, Python itself, word lists, models. Their licences allow it, but nearly all ask for their notice to go with every copy, and the app gave none.
Nothing stopped a package with a licence like the GPL, which would ask for our code to be opened, from getting in with an update.

## Decision

- **`LICENSE` says "all rights reserved"**, in English and Spanish, for the code, the art, the music, the texts and the name. It leaves out what others made, and what GitHub's terms allow while the repository is public.
- **The owner is written "Ignitro"**, in `LICENSE` and in `COPYRIGHT` (`frontend/src/lib/app.ts`), until there is a company.
- **Every build collects the licences of what it ships** (`frontend/scripts/licenses.mjs`), from the packages themselves and from the notices kept beside our files, and the app shows them at `/licenses`.
- **The build and a test fail on a licence that isn't in a short list** of those that only ask for a notice, or that cover only their own files (the MPL).

[licensing.md](../licensing.md) says how to add something, and what is still open.

## Options considered

- **An open source license** (MIT, or AGPL to discourage closed copies): it would invite contributions, but it also lets anyone publish the same game, and can't be taken back from the copies already made.
- **"Source available"** (BSL, PolyForm): permissions for uses that nobody has asked for.
- **A private repository:** the code would be hidden, not only protected. The owner chose to leave it public. On GitHub's free plan it would also lose the branch rules and most of the minutes for the checks.
- **A list of notices written by hand and committed:** no script, but wrong after the first update, and a conflict between branches.
- **Licences collected in each build** (chosen).

## Consequences

- Nobody can contribute without agreeing first on whose their code is.
- The code can still be read by anyone. The license is a right to complain about a copy, not a lock.
- A dependency with an unusual licence stops the build until somebody reads it.
- The list is 1.5 MB, nearly all of it MediaPipe's notices. It isn't kept for offline use on the site, and each text is drawn only when it is opened.
- The check can't see what isn't an npm package: a picture or a sound still depends on whoever adds it writing where it came from.
