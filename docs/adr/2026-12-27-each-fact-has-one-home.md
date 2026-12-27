# Each fact has one home

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

The repository's docs guide both people and Claude, and a wrong one misleads both.
After [one file per entry](2026-12-23-one-file-per-entry.md) the instruction files grew again.
The three `CLAUDE.md` files had about 10,000 words, loaded in every session, and most of them retold what the code's own comments say.

A copy goes stale when its original changes. Checked against the code, the docs still described:

- Parts that were gone: a seña wheel, a timing constant, six avatars instead of ten, settings tabs with old names.
- API errors that no longer happen, such as client-side bots refused in Modo Fiesta.
- The plan of Modo Fiesta beside what was built, with different rules for the same thing.
- Two opposite instructions for the same Vercel setting in one guide.

Nothing said which one to believe.

## Decision

**A fact is written once, in the place that changes with it.** Everything else links to it.

- **What a file does** is in the comment on top of it, never in a list in a doc.
- **`.claude/rules/<name>.md`** says of a game or a part only what its files can't: what crosses them, what surprises and why. Its `paths` load it.
- **The three `CLAUDE.md` files** keep what holds for everything, with a table of where the rest is.
- **A guide in `docs/`** describes what is built. A plan that has been built is rewritten as that.
- **The logs** (`docs/adr/`, `docs/ui-decisions/`, the bot lab's notes) are history: true on their date, and never corrected.
- **When two disagree,** the code and its tests say what the app does, and the reglamento says what a rule should be. Whoever finds it fixes the wrong one.

`backend/tests/test_docs.py` fails when a link between docs points to a file that isn't there, or when a doc is empty.

## Options considered

- **Merge everything into a few long documents:** fewer files, but a session would load all of it for any task, and every branch would edit the same ones.
- **Generate the docs from the code:** never stale for lists of files or routes, but `ls`, the comments and Swagger already give those, and it can't write the why.
- **Leave the text and fix only the errors:** the copies would go stale again.
- **One home for each fact** (chosen).

## Consequences

- The instructions loaded in every session go from about 10,000 words to about 2,200. The rest loads with the files it is about.
- A module without a good comment on top is now a hole in the docs, not only untidy.
- Someone who reads only a guide has to open the code for the details.
- A test can find a dead link, not a false sentence: review still has to.
