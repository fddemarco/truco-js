# Backgammon's hard bot is a small network, kept as Python data

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

A good backgammon bot can't be a search: a roll has 21 outcomes and each leaves about 20 boards, so looking three turns ahead is already millions of boards. It needs to know what a board is worth, and hand-written rules for that play like a careful beginner. Since the 1990s every strong program has learned it by playing against itself.

Whatever knows it has to run in two places: in the API, a serverless function that must start fast, and in the player's browser, where the same Python runs in Pyodide for offline games. Every dependency there is a download.

## Decision

`tools/backgammon/train.py` teaches a network of 196 inputs, 80 hidden units and 5 answers (the chance of winning, and of each kind of gammon) by playing 600,000 partidas against itself, as TD-Gammon did. It runs by hand, takes about twenty minutes and needs numba, which only the tool depends on. It writes the weights, as whole thousandths, into `backend/app/backgammon/network.py`: one text constant of 43 KB, committed like any generated file.

The engine reads it with plain Python: no numpy, no model file, no machine learning library. The bot looks one roll ahead at its four best boards. On the four-core machine that trained it, a turn takes 15 ms on average and 0.4 s at worst.

## Options considered

- **Hand-written rules only.** Nothing to train, but it is the `normal` level: the network beats it 80% of the time without looking ahead, and 85% looking one roll ahead.
- **GNU Backgammon or its weights.** Far stronger, but it is C under the GPL, which would reach this repository, and it doesn't run in the browser as it is.
- **numpy or an ONNX runtime.** Faster at run time, for several MB more in the browser and in the function. Plain Python is already fast enough at this size.
- **Training in CI or at build time.** Repeatable, but twenty minutes a build for something that changes only when the network does.

## Consequences

- The offline game and the server play exactly the same, with no new dependency.
- `network.py` can't be reviewed by reading it. `train.py --check` compares the tool's moves with the engine's, and `tests/backgammon/test_bots.py` checks that it opens as the books say and beats the level below.
- What a board looks like to the network is written twice, in the tool and in `evaluate.py`: they change together, and then it has to learn again.
- A bigger network would play better and slower. Pyodide is several times slower than Python on a computer, so the worst turn is what to watch on a phone.
