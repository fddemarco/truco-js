# One file per entry in what every branch writes to

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

Several pieces of work run at once, each on its branch, and `main` moves many times a day. Every merge in the history up to #122 was replayed (180 of them): 53 had conflicts, 38 of those since 2026-12-21.

| Where                                                      | Merges with a conflict there |
| ---------------------------------------------------------- | ---------------------------- |
| `docs/ui-decisions/README.md`, a table with a row per pull request | 22                   |
| `frontend/CLAUDE.md`, `CLAUDE.md`, `backend/CLAUDE.md`     | 20, 15 and 9                 |
| `README.md`, `docs/api.md`                                 | 12 and 11                    |
| `routers/games.py`, `games.ts`, the generated `schema.d.ts` | 12, 13 and 12               |

Almost none was a disagreement. In 12 merges the only conflict was the UI log, where two branches had added a row at the end of the same table. The instruction files had a paragraph of up to 14,000 characters on one line, so any two edits to it clashed, and the list of games was written out in a dozen sentences that every new game changed.

A shared sequence fails without a conflict too: two branches take the same next number, git merges both, and only a person notices. The record that is now 0006 was written as 0005 while another branch took that number.

Those instruction files also cost something every time: about 65 KB of `CLAUDE.md` were loaded in every session, whatever it was about.

## Decision

What several branches add to is a directory, not a file. Each entry is a file of its own, and the directory is the index.

- **Decisions:** `docs/ui-decisions/` and `docs/adr/` have a file per decision, named `YYYY-MM-DD-slug.md`, and no list in their README. ADRs 0001 to 0021 keep their numbers, which code cites.
- **Instructions for Claude:** what is about one game or one part is in `.claude/rules/<name>.md`, whose `paths` load it when one of its files is read. The three `CLAUDE.md` files keep what is true for everything.
- **The API guide:** a game's own routes are in `docs/api/<game>.md`.
- **The list of games** is written once, in `games.ts` (and `GameKind`). Prose and docstrings point at it.
- **In shared prose,** one sentence per line, and lists instead of padded tables.

`backend/tests/test_docs.py` keeps it so: it fails when an entry's name breaks the pattern, when a README starts listing entries again, when a table game has no file of its own, or when a rule's paths match nothing.

## Options considered

- **`merge=union` in `.gitattributes`:** one line, and git keeps both sides of a log. It only works where git does the merge with that file, it silently keeps both versions of an edited line, and it does nothing for paragraphs or numbers.
- **Fewer branches at once, or a merge queue:** no conflicts by waiting. It gives up working in parallel, which is the point.
- **Generate the index of each log:** nicer to browse, but the generated file is again one that every branch changes.
- **Number new entries with their pull request:** unique, but the number isn't known until the pull request is open, so each one needs another commit.
- **A file per entry** (chosen).

## Consequences

- Replaying the 53 conflicts with both sides in this layout, the 22 in the UI log and the 3 in the ADR index are gone, and 21 of the merges have none left. Of the other 32, 14 are between games built at the same time (below), and in the rest two branches mostly did change the same part.
- Two branches can log a decision, or change two games, without touching the same file. Two edits to the same game or the same part still conflict.
- The logs have no table to skim: `ls` gives dates and subjects, and `grep` the rest.
- A session loads about 15 KB of root instructions, plus the files of what it works on. Someone who changes a file only through a shell command doesn't load its rule, so the root file says where they are.
- A new table game still adds a line to about a dozen shared lists in code (`GameKind`, `create.py`, `local.py`, `room_games.py`, the hub, the messages). Two games built at once will conflict there until each game registers itself.
- The bot lab's notes (`notebook/notes/`) are still numbered in sequence, since the notebook cites them everywhere. Two branches that run the lab at once have to renumber.
