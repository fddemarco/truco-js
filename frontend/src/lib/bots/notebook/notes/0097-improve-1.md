# 0097 improve-1

2026-12-21

## Hypothesis

Trained on the decisions that cost rl-falta-lover-clutch most, each rewarded by what it is worth, a candidate beats it over the pool on fresh deals and holds as well against the saved exploiters.

## Command

```
pnpm lab improve --seed 3000
```

## Results

**rl-falta-lover-clutch** loses -0.01% of the match per decision by its choices, over 705,220 decisions (200,036 hands); the costliest tenth of them hold 81% of it.

| Decisions | Lost each time | Better             | Example                                                            |
| --------- | -------------- | ------------------ | ------------------------------------------------------------------ |
| 1.08%     | 0.8%           | deck               | hand, 6-8, tally 5                                                 |
| 0.47%     | 1.4%           | deck               | hand, 22-16, tally 5                                               |
| 0.66%     | 0.6%           | a card             | hand, 19-7, tally 29                                               |
| 0.38%     | 0.9%           | falta envido       | hand, 20-13, tally 31                                              |
| 0.65%     | 0.3%           | a card             | hand, 6-3, tally 29                                                |
| 0.12%     | 1.4%           | truco or its raise | pie, 14-4, tally 7; rounds won; rival: falta envido, me: no quiero |
| 1.00%     | 0.2%           | truco or its raise | hand, 4-4, tally 20                                                |
| 0.41%     | 0.4%           | truco or its raise | hand, 4-5, tally 3                                                 |
| 0.02%     | 7.5%           | falta envido       | hand, 25-29, tally 3                                               |
| 0.84%     | 0.1%           | a card             | hand, 9-9, tally 6                                                 |
| 0.21%     | 0.5%           | truco or its raise | hand, 1-1, tally 3                                                 |
| 0.01%     | 7.1%           | falta envido       | pie, 29-25, tally 21; rival: envido                                |
| 0.03%     | 2.8%           | falta envido       | hand, 27-25, tally 23                                              |
| 0.11%     | 0.8%           | truco or its raise | pie, 1-1, tally 33                                                 |
| 0.01%     | 10.5%          | falta envido       | hand, 24-28, tally 3                                               |

**rl-improve-0097 vs champion: +1.3% +/- 0.2 (better)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 3003, target 30, 26.8 s. ms per decision: rl-improve-0097 mean 0.0068, p50 0.0058, p95 0.0098; champion mean 0.0066, p50 0.0058, p95 0.0096.

| Opponent             | rl-improve-0097 | champion       | Difference    |
| -------------------- | --------------- | -------------- | ------------- |
| fox                  | 71.3% +/- 1.2   | 68.2% +/- 1.2  | +3.1% +/- 1.2 |
| rl-straight-2-clutch | 73.2% +/- 1.1   | 70.7% +/- 1.1  | +2.5% +/- 1.0 |
| odds2-pool-1         | 73.5% +/- 1.2   | 71.4% +/- 1.2  | +2.1% +/- 1.0 |
| rl-maniac2-mem       | 73.8% +/- 1.1   | 72.0% +/- 1.1  | +1.9% +/- 0.9 |
| rl-match-nomem       | 74.1% +/- 1.1   | 72.5% +/- 1.1  | +1.6% +/- 0.9 |
| comeback             | 77.2% +/- 1.1   | 75.4% +/- 1.1  | +1.8% +/- 1.0 |
| scorekeeper          | 77.8% +/- 1.1   | 77.4% +/- 1.1  | +0.4% +/- 1.0 |
| falta lover          | 78.9% +/- 1.2   | 80.8% +/- 1.1  | -1.9% +/- 0.8 |
| straight             | 81.0% +/- 1.1   | 82.4% +/- 1.1  | -1.4% +/- 0.9 |
| heater               | 82.3% +/- 1.1   | 78.6% +/- 1.1  | +3.7% +/- 1.0 |
| greedy               | 82.9% +/- 1.1   | 81.2% +/- 1.1  | +1.7% +/- 0.9 |
| mirror               | 83.9% +/- 1.0   | 82.3% +/- 1.1  | +1.6% +/- 0.9 |
| bluffer              | 84.9% +/- 1.0   | 85.3% +/- 1.0  | -0.4% +/- 0.8 |
| sheriff              | 85.8% +/- 1.0   | 83.0% +/- 1.1  | +2.8% +/- 0.9 |
| trapper              | 85.8% +/- 1.0   | 82.7% +/- 1.1  | +3.1% +/- 1.0 |
| caller               | 86.3% +/- 1.0   | 81.1% +/- 1.1  | +5.2% +/- 0.9 |
| shover               | 88.8% +/- 0.9   | 87.5% +/- 1.0  | +1.3% +/- 0.8 |
| maniac               | 89.9% +/- 0.9   | 89.9% +/- 0.9  | +0.1% +/- 0.7 |
| envido lover         | 90.1% +/- 0.9   | 87.4% +/- 1.0  | +2.6% +/- 0.8 |
| chameleon            | 90.1% +/- 0.9   | 90.2% +/- 0.9  | -0.0% +/- 0.8 |
| thrifty              | 91.4% +/- 0.8   | 91.3% +/- 0.8  | +0.1% +/- 0.6 |
| tidy                 | 94.0% +/- 0.7   | 93.8% +/- 0.7  | +0.1% +/- 0.5 |
| random               | 95.4% +/- 0.6   | 95.1% +/- 0.7  | +0.3% +/- 0.7 |
| cautious             | 100.0% +/- 0.0  | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool                 | 83.8% +/- 0.5   | 82.5% +/- 0.5  | +1.3% +/- 0.2 |

Afterwards, by hand: two fresh hunters against each (180,000 matches, seeds 41 and 42), all of them saved, then every saved exploiter against both (2,000 duplicate match pairs each, seed 3004).

| Hunter trained against         | Wins against rl-improve-0097 | Wins against rl-falta-lover-clutch |
| ------------------------------ | ---------------------------- | ---------------------------------- |
| rl-improve-0097, seed 41       | 81.4%                        | 78.5%                              |
| rl-improve-0097, seed 42       | 85.3%                        | 65.4%                              |
| rl-falta-lover-clutch, seed 41 | 68.0%                        | 75.8%                              |
| rl-falta-lover-clutch, seed 42 | 68.0%                        | 74.6%                              |

## Verdict

Verdict: iterate

The loop passed it: 1.3% +/- 0.2 over the pool, and the best of the 11 exploiters saved by then wins 63.3% against it, 72.1% against the champion. Hunters trained against it win more: 85.3% at best, against 78.5% for the champion. Not promoted then. Since ADR 0009 the pool alone decides, and by that rule it passes.
