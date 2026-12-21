# 0097 improve-1

2026-12-21

## Hypothesis

Trained on the decisions that cost rl-faltero-clutch most, each rewarded by what it is worth, a candidate beats it over the pool on fresh deals and holds as well against the saved exploiters.

## Command

```
pnpm lab improve --seed 3000
```

## Results

**rl-faltero-clutch** loses -0.01% of the partido per decision by its choices, over 705,220 decisions (200,036 manos); the costliest tenth of them hold 81% of it.

| Decisions | Lost each time | Better             | Example                                                            |
| --------- | -------------- | ------------------ | ------------------------------------------------------------------ |
| 1.08%     | 0.8%           | mazo               | mano, 6-8, tanto 5                                                 |
| 0.47%     | 1.4%           | mazo               | mano, 22-16, tanto 5                                               |
| 0.66%     | 0.6%           | a card             | mano, 19-7, tanto 29                                               |
| 0.38%     | 0.9%           | falta envido       | mano, 20-13, tanto 31                                              |
| 0.65%     | 0.3%           | a card             | mano, 6-3, tanto 29                                                |
| 0.12%     | 1.4%           | truco or its raise | pie, 14-4, tanto 7; rondas won; rival: falta envido, me: no quiero |
| 1.00%     | 0.2%           | truco or its raise | mano, 4-4, tanto 20                                                |
| 0.41%     | 0.4%           | truco or its raise | mano, 4-5, tanto 3                                                 |
| 0.02%     | 7.5%           | falta envido       | mano, 25-29, tanto 3                                               |
| 0.84%     | 0.1%           | a card             | mano, 9-9, tanto 6                                                 |
| 0.21%     | 0.5%           | truco or its raise | mano, 1-1, tanto 3                                                 |
| 0.01%     | 7.1%           | falta envido       | pie, 29-25, tanto 21; rival: envido                                |
| 0.03%     | 2.8%           | falta envido       | mano, 27-25, tanto 23                                              |
| 0.11%     | 0.8%           | truco or its raise | pie, 1-1, tanto 33                                                 |
| 0.01%     | 10.5%          | falta envido       | mano, 24-28, tanto 3                                               |

**rl-improve-0097 vs champion: +1.3% +/- 0.2 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 3003, target 30, 26.8 s. ms per decision: rl-improve-0097 mean 0.0068, p50 0.0058, p95 0.0098; champion mean 0.0066, p50 0.0058, p95 0.0096.

| Opponent            | rl-improve-0097 | champion       | Difference    |
| ------------------- | --------------- | -------------- | ------------- |
| zorro               | 71.3% +/- 1.2   | 68.2% +/- 1.2  | +3.1% +/- 1.2 |
| rl-derecho-2-clutch | 73.2% +/- 1.1   | 70.7% +/- 1.1  | +2.5% +/- 1.0 |
| odds2-pool-1        | 73.5% +/- 1.2   | 71.4% +/- 1.2  | +2.1% +/- 1.0 |
| rl-maniac2-mem      | 73.8% +/- 1.1   | 72.0% +/- 1.1  | +1.9% +/- 0.9 |
| rl-partido-nomem    | 74.1% +/- 1.1   | 72.5% +/- 1.1  | +1.6% +/- 0.9 |
| remador             | 77.2% +/- 1.1   | 75.4% +/- 1.1  | +1.8% +/- 1.0 |
| scorekeeper         | 77.8% +/- 1.1   | 77.4% +/- 1.1  | +0.4% +/- 1.0 |
| faltero             | 78.9% +/- 1.2   | 80.8% +/- 1.1  | -1.9% +/- 0.8 |
| derecho             | 81.0% +/- 1.1   | 82.4% +/- 1.1  | -1.4% +/- 0.9 |
| calentador          | 82.3% +/- 1.1   | 78.6% +/- 1.1  | +3.7% +/- 1.0 |
| codicioso           | 82.9% +/- 1.1   | 81.2% +/- 1.1  | +1.7% +/- 0.9 |
| mirror              | 83.9% +/- 1.0   | 82.3% +/- 1.1  | +1.6% +/- 0.9 |
| mentiroso           | 84.9% +/- 1.0   | 85.3% +/- 1.0  | -0.4% +/- 0.8 |
| sheriff             | 85.8% +/- 1.0   | 83.0% +/- 1.1  | +2.8% +/- 0.9 |
| trampero            | 85.8% +/- 1.0   | 82.7% +/- 1.1  | +3.1% +/- 1.0 |
| caller              | 86.3% +/- 1.0   | 81.1% +/- 1.1  | +5.2% +/- 0.9 |
| shover              | 88.8% +/- 0.9   | 87.5% +/- 1.0  | +1.3% +/- 0.8 |
| maniac              | 89.9% +/- 0.9   | 89.9% +/- 0.9  | +0.1% +/- 0.7 |
| envidioso           | 90.1% +/- 0.9   | 87.4% +/- 1.0  | +2.6% +/- 0.8 |
| camaleon            | 90.1% +/- 0.9   | 90.2% +/- 0.9  | -0.0% +/- 0.8 |
| ahorrativo          | 91.4% +/- 0.8   | 91.3% +/- 0.8  | +0.1% +/- 0.6 |
| prolijo             | 94.0% +/- 0.7   | 93.8% +/- 0.7  | +0.1% +/- 0.5 |
| random              | 95.4% +/- 0.6   | 95.1% +/- 0.7  | +0.3% +/- 0.7 |
| cauteloso           | 100.0% +/- 0.0  | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool                | 83.8% +/- 0.5   | 82.5% +/- 0.5  | +1.3% +/- 0.2 |

Afterwards, by hand: two fresh hunters against each (180,000 partidos, seeds 41 and 42), all of them saved, then every saved exploiter against both (2,000 duplicate partido pairs each, seed 3004).

| Hunter trained against     | Wins against rl-improve-0097 | Wins against rl-faltero-clutch |
| -------------------------- | ---------------------------- | ------------------------------ |
| rl-improve-0097, seed 41   | 81.4%                        | 78.5%                          |
| rl-improve-0097, seed 42   | 85.3%                        | 65.4%                          |
| rl-faltero-clutch, seed 41 | 68.0%                        | 75.8%                          |
| rl-faltero-clutch, seed 42 | 68.0%                        | 74.6%                          |

## Verdict

Verdict: iterate

The loop passed it: 1.3% +/- 0.2 over the pool, and the best of the 11 exploiters saved by then wins 63.3% against it, 72.1% against the champion. Hunters trained against it win more: 85.3% at best, against 78.5% for the champion. Not promoted; the four hunters join the saved exploiters, and with them the loop's check rejects it.
