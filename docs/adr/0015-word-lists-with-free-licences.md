# 0015. The word game's dictionaries come from free word lists, built into files in the repo

- **Status:** Accepted
- **Date:** 2026-12-22
- **Pull request:** #PRNUM

## Context

Letrero, the crossword game on a board, needs a dictionary in Spanish and one in English that says which words count, at every play. The app is a public site in a public repository, so whatever it ships it also redistributes. The word lists that the best-known game of this kind uses in tournaments are copyrighted and not licensed for that. Many lists on the web copy them, or don't say where they come from.

The same Python engine checks words in two places: serverless functions, which start cold and read nothing from local disk but their own code, and the browser, through Pyodide, for offline games (ADR 0010 and the offline worker). The bots look for every legal play on the board, which means thousands of lookups by prefix per move. Spanish has about half a million word forms, since every verb has dozens.

## Decision

- **English is ENABLE,** which its authors placed in the public domain. **Spanish is made from RLA-ES,** the open spelling dictionaries LibreOffice uses (the Argentine one, so voseo counts, and the general one), under the Mozilla Public License 1.1, one of the three it offers. Small lists of our own add words they lack and take out abbreviations.
- **How common each word is comes from wordfreq** (CC BY-SA 4.0). Only the bots use it: the easier ones know fewer words. It never decides whether a word counts.
- **`tools/words/build.py` makes the files from sources pinned by version and SHA-256,** and the results are committed in `backend/app/palabras/words/`, each under its source's licence (`LICENSES.md` there). `--check` proves the committed files are what the sources give, and `--dump` prints the words.
- **Each dictionary is one file, a word graph** (a DAWG: words share their beginnings and endings), 4 bytes per edge. It is read as it is, without unpacking or building anything, by pure Python.
- **Only the engine decides whether a word counts.** The browser counts a play's points while it is being put down, but doesn't have the dictionary at an online table: a play with an unknown word is refused, and costs nothing.

## Options considered

- **A tournament list** (Collins, NWL, FISE/Lexicon): the words serious players expect, but copyrighted. Ruled out.
- **The Real Academia's dictionary:** the authority in Spanish, but its text isn't free and it has no list of forms.
- **Lists from code repositories with no clear origin:** easy, and some are complete, but nobody can say they are free. Ruled out.
- **A dictionary service:** no files to ship, but a request per word, no offline games, and bots couldn't search.
- **A table in the database:** the search would be thousands of queries a move, and offline games have no database.
- **Plain word lists, loaded into a set:** 6 MB of Spanish text and about 45 MB of memory at every cold start, and a set can't be searched by prefix. The graph is 360 KB and ready at once.
- **Free lists, built into a graph and committed** (chosen).

## Consequences

- The dictionaries add 0.8 MB to the backend, and with the common words about 1.5 MB to what the offline worker loads and the service worker keeps.
- Words can differ from what a tournament player expects. RLA-ES is a spelling dictionary, so it has some words nobody would play and lacks some new ones. The fix is a line in `tools/words/`, a rebuild and a commit.
- The Spanish file and the common words keep their own licences. Anyone who reuses them has to follow those, and changes to the Spanish list must be offered under the MPL too (they are: the script and our lists are in the repository).
- A new language needs a free list, a tile set and a test, nothing else. A list whose licence isn't clear doesn't get in.
- A play that was legal can stop being so after a rebuild. A stored partida keeps its board, not its dictionary, so nothing breaks.
