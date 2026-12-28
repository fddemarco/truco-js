# Weaker bots forget and misjudge, and never move at random

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

- The levels under the champion, and the rivals in between of the story, were a strong bot that made 5% to 50% of its moves at random.
- A random move isn't a mistake that anybody makes. The easiest level folded about once per partido a hand that wins at least 7 times in 10.
- The levels are used by the menus, the story and what it opens, and by the games being played, which keep the bot's key.

## Decision

A weaker bot always plays its best, as it sees the table (`bots/beginner.ts`), and what is wrong is what it sees:

- **It forgets,** for the champion's net: how the rival played in the earlier manos, the score, the cards of the rondas closed, or what was sung in the mano. Those inputs are taken out.
- **It doubts,** for the same net: it chooses among the moves it likes, and never one it likes a thousand times less than its favourite.
- **It misjudges its hand,** for any bot: it takes a card for another near it in truco's order, or counts its envido a few steps off. It believes so for the whole mano, so its moves fit together.

What each level has is in `lib/bots/levels.ts`. The keys stay (`deep-32-long~25`): the number is now the level's name, not a percentage of anything.
With any other bot the number is the chance of misjudging each card (`mentiroso~50`).

The rules of [a mano that is decided](2026-12-28-bots-know-when-the-mano-is-decided.md) go before all this: they look at the real cards, so no level raises a lost mano nor folds a sure one.

## Options considered

Measured against the table's other bots, 800 partidos with each, before the rules of a decided mano. “Folds” is how many times per partido it folds a hand that wins at least 7 times in 10, and “mistakes” is all the obvious ones: those, wasting a card, paying a lost truco, and betting on a poor envido or refusing a very good one. The list of mistakes is ours.

| Option | Elo | Folds | Mistakes |
| --- | --- | --- | --- |
| Random moves, 10% | 1530 | 0.56 | 1.40 |
| Only doubts | 1559 | 0.24 | 1.10 |
| **Forgets** | 1548 | 0.01 | 0.23 |
| Random moves, 25% | 1345 | 1.01 | 2.07 |
| Only doubts | 1381 | 0.59 | 1.73 |
| Early in training | 1356 | 0.38 | 2.38 |
| **Forgets, doubts and misjudges** | 1402 | 0.19 | 1.00 |
| Random moves, 50% | 1174 | 1.37 | 2.69 |
| Only doubts | 1172 | 1.15 | 2.63 |
| **Forgets, doubts and misjudges** | 1187 | 0.18 | 2.32 |

- **Only doubts** (a higher temperature on the net's policy) ends up as random as what it replaces.
- **Early in training:** for its first 3,000 partidos a net sings envido with any cards, and then it jumps about 200 points. There is no level to choose in between, and each would be another net to download.

## Consequences

- A level isn't the weaker one by its Elo alone. Without what was sung, the net loses to weaker bots but breaks even with the whole champion (49% for the whole one), so the highest level forgets the score instead (60%).
- The easiest level still makes many mistakes, most of them about the envido.
- Forgetting needs a net that reads its inputs apart, so the rule bots only misjudge.
- **With partners** the levels are the same ones, over the net of each table and kind (`bots/teambeginner.ts`), with three differences:
  - The señas a bot makes are of the cards it really has, and no level forgets the ones it noticed: its partners may be people.
  - The kind that sees its partners' cards gets those wrong too, as it does its own.
  - It never says no quiero to what its team's cards make sure, whatever it believes.
- After changing the champion or a level, run `pnpm lab elo` and `pnpm lab roster` (`pnpm lab team roster` with partners), and measure the story's leagues again.
