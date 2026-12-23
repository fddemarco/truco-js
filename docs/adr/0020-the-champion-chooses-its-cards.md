# 0020. The champion is a net that sees its cards and chooses which one to play

- **Status:** Accepted
- **Date:** 2026-12-23
- **Pull request:** #PRNUM

## Context

The one against one champion is the strongest bot at the table, the source of assisted mode's hints and the bot every later one is measured against. Since the first RL bots it was the same kind of net (`rl`): one layer of 32 units over 34 summary numbers, which decides when to sing and answer. Which card to play was a fixed rule.

- Three days of training changes (rewards, rivals, memory) moved it a few points at a time.
- Its weak spots were wide: the best saved hunter (a bot trained only to beat one other bot) wins about 8 partidos in 10 against it, and 9 in 10 once it is trained more against the pool (`rl-control`, note 0105).
- The bots run in the browser of whoever hosts the game, so a net's size is download and its time is the player's phone.

## Decision

- **The champion's family is `deep`** (`bots/deep.ts`): two layers that read the cards themselves, one by one, and who sang what in each ronda, and choose among the cards in hand as well as the cantos. It still sees only what its seat may know, and a test swaps the rival's hidden cards to prove it.
- **It is trained by `pnpm lab deep`** (`lab/deep.ts`): it first imitates an earlier bot, then plays the pool. Every legal move of half its decisions is replayed on the same cards, as in [0006](0006-reward-decisions-and-gate-promotions.md), and the policy moves toward all of them at once, held close to the one that played.
- **Nets stay small.** The champion has two layers of 32, 13,000 weights in 18 kB, and takes about 0.01 ms per decision. Weights are stored in 8 bits, once per bot: the difficulty levels point to the champion's instead of repeating it.
- **Reports include rivals held out of training** (`pnpm lab compare`), beside the pool. The pool still decides whether a bot may replace the champion ([0009](0009-promote-on-the-test-population-alone.md)); between two that may, the one that does better on held-out rivals wins, because people aren't in the pool.

## Options considered

All trained for 15 minutes on 4 cores from the same start, one run each, and compared on fresh deals (note 0105). Gains are partidos won over the old champion.

| Option                                          | Over the pool | On held-out rivals |
| ----------------------------------------------- | ------------- | ------------------ |
| Keep the `rl` net, train it more (control)      | +3.6%         | +5.4%              |
| 128 units, the card still by rule               | +5.9%         | +20.4%             |
| 128 units, choosing the card                    | +9.7%         | +24.3%             |
| The same, learning each move's worth (DouZero)  | +8.4%         | +29.8%             |
| The same, with a learned memory (average / GRU) | +10.3% / +10.2% | +24.7% / +23.1%  |
| **32 units, choosing the card**                 | +10.7%        | +27.7%             |

Two were then trained longer, and compared on 1,000 pairs per rival (note 0110):

| Option                                                | Over the pool | On held-out rivals | Against the old champion |
| ----------------------------------------------------- | ------------- | ------------------ | ------------------------ |
| **32 units, 55 minutes in all** (chosen)              | 94.7%         | 89.1%              | 90.8%                    |
| 64 units with a learned memory of the rival, 55 minutes | 96.2%       | 86.3%              | 92.3%                    |
| The old champion                                      | 81.7%         | 56.8%              |                          |

- **The wider net with memory** knows its training rivals better and new ones worse, and loses to the chosen one head to head (48.1% ±1.2). It is three times the size.
- **Search while playing** on top of the net gained nothing clear (+0.4% ±0.5) for about 280 times the time per decision (note 0106).
- **PyTorch or a GPU:** not needed at this size, and the trainer shares the simulator and the bots with the app.

## Consequences

- The champion goes from 1556 to 1785 Elo on the same scale (`ratings.md`), and the worst result against a held-out bot from 20.6% to 74.3%.
- Its “difficult” level (one move in ten at random) is now about as strong as the old champion.
- `pnpm lab improve` trains `rl` nets only, so it no longer applies to the champion: go on with `pnpm lab deep --init champion`.
- As since 0009, no new hunter was trained against it. The saved ones do much worse against it than against the old champion, but they were trained against other bots, so that isn't a bound.
