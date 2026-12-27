# Truco's rules are written in our own words, with the numbers the code cites

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

The reglamento is the spec, and truco's was a copy of a tournament's: the 2026 text of Se Pica Truco Series Argentina.
The app showed it whole, translated it, and named the tournament on truco's home page.
Their site says that the text is theirs, and nobody asked for permission. Rules belong to nobody, but a text does, and their name in the app could look like they back it.
Half of it was also about running a tournament (enrolment, prizes, judges, cameras), which the app doesn't do.

The engine, its tests, the tutorial and the docs cite the rules by number, in hundreds of comments.

## Decision

- **`docs/reglamento-truco.md` replaces it.** We wrote it, and it says only what the engine does, in both rule modes.
- **A rule keeps the number it had.** The numbers have gaps, and a new rule takes a free one: they are never moved.
- **The players' pages (`frontend/src/lib/rules/`) are ours too:** shorter, by topic, without numbers.
- **The app doesn't name Se Pica.** The reglamento cites it once, as its source.

## Options considered

- **Ask Se Pica for permission:** the text could stay, but the app would depend on their answer, and would still show rules that it doesn't play. The owner chose to rewrite.
- **Number the rules again from 1:** a tidier document, and hundreds of comments to change with a chance of citing the wrong rule each time.
- **Keep the numbers** (chosen).

## Consequences

- Nothing changes in how the game plays.
- When a rule of a real table changes, nobody updates ours for us: the reglamento is what we decide.
- The decision logs, the bot lab's notes and git's history still name the old document. They are history.
- The same holds for every game: read the sources, and write the rules again.
