# English is the language of the code, and a player reads only their own

- **Status:** Accepted
- **Date:** 2027-01-02

## Context

The code mixed two languages: `mano`, `seña`, `fósforos`, `/damas` and `casita` beside English names, in identifiers, file names, routes, comments and docs.
What an English player read was mixed too: "Play the mano", "Go to the mazo".
ADR 0021 had kept old identifiers, because changing them means migrating what each browser has stored.

## Decision

- **What has a single version is in English:** code, ids, file names, routes, assets, docs, comments and `/dev`.
- **What a player reads is written twice,** whole in Spanish and whole in English, names of avatars, teams, songs and games included.
- **These words stay in Spanish everywhere:** truco, retruco, vale cuatro, envido, real envido, falta envido, flor, contraflor, al resto, quiero, no quiero, son buenas, pica-pica, ancho, and the games escoba, chinchón, conga, burako and generala.
- **Each other word has one translation,** in [vocabulary.md](../vocabulary.md).
- **What a browser has stored is translated once,** as the app starts: `frontend/src/lib/renamed.ts` is the only file that knows the old ids.
- **Old links still open:** `frontend/src/lib/legacy.ts` sends them to today's page.

What ADR 0021 decided on the app's own name still holds: Ignitro for players, `truco` in the repository and the storage.

## Options considered

- **Translate only what players see:** cheaper, but each new name would still need a choice of language, and the code would go on mixing them.
- **Rename and let what was stored go:** no table of old ids to keep, but a player would lose matchsticks, achievements and the story.
- **Accept both ids in every parser:** nothing to migrate, but the old names would stay all over the code for good.
- **Rename and translate once** (chosen).

## Consequences

- The table of old ids can go once no browser that matters has data from before this change.
- **Games in progress are lost,** on the device and on a server: they are pickles of classes that have moved. A story's match that was on the table is dealt again.
- The seal of the purse is the same: a purse is opened, translated and sealed again, and one whose seal is broken is left as it was.
- **The accounts' rows aren't translated.** `account_movement.what` holds ids of the shop and the achievements, but accounts have never been deployed. A local database with one can be deleted. The column `fosforos` keeps its name, as do the migrations already in `main`.
- The marketing images and Novice's script have Spanish of their own: they are texts for a Spanish audience, not the code's.
