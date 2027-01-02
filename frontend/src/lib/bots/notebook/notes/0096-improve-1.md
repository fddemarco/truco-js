# 0096 improve-1

2026-12-21

## Hypothesis

Trained on the decisions that cost rl-falta-lover-clutch most, each rewarded by what it is worth, a candidate beats it over the pool on fresh deals and is no easier to exploit.

## Command

```
pnpm lab improve --cycles 1 --workers 3 --seed 2000 --hunters hunter-versus,hunter-replay,hunter-falta-lover-29,hunter-falta-lover-30
```

## Results

**rl-falta-lover-clutch** loses 0.11% of the match per decision by its choices, over 719,985 decisions (200,000 hands); the costliest tenth of them hold 70% of it.

| Decisions | Lost each time | Better             | Example                                                              |
| --------- | -------------- | ------------------ | -------------------------------------------------------------------- |
| 1.06%     | 0.7%           | deck               | hand, 18-4, tally 5                                                  |
| 0.45%     | 1.2%           | deck               | hand, 4-1, tally 7                                                   |
| 0.98%     | 0.5%           | truco or its raise | hand, 22-11, tally 25                                                |
| 0.02%     | 21.6%          | falta envido       | mano, 11-19, tanto 23; rival: truco, me: envido, rival: real envido  |
| 0.02%     | 19.8%          | falta envido       | mano, 9-7, tanto 3; rival: truco, me: envido, rival: real envido     |
| 0.02%     | 20.1%          | falta envido       | mano, 20-6, tanto 23; rival: truco, me: envido, rival: real envido   |
| 0.99%     | 0.4%           | truco or its raise | hand, 3-5, tally 26                                                  |
| 0.02%     | 23.7%          | falta envido       | mano, 2-1, tanto 25; rival: truco, me: envido, rival: real envido    |
| 0.34%     | 1.1%           | truco or its raise | pie, 2-3, tally 7; rounds won; rival: envido, me: no quiero          |
| 0.66%     | 0.5%           | a card             | hand, 5-2, tally 27                                                  |
| 0.21%     | 1.2%           | truco or its raise | pie, 20-14, tally 5; rounds won; rival: envido, me: no quiero        |
| 0.24%     | 1.0%           | truco or its raise | pie, 23-21, tanto 6; rival: envido, me: no quiero                    |
| 0.16%     | 1.5%           | truco or its raise | hand, 19-9, tally 24; rounds lost, won; me: envido, rival: no quiero |
| 0.67%     | 0.3%           | a card             | hand, 1-1, tally 27                                                  |
| 0.30%     | 0.7%           | truco or its raise | pie, 0-0, tally 21                                                   |

**rl-improve-0096 vs champion: +2.5% +/- 0.3 (better)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 2003, target 30, 50.9 s. ms per decision: rl-improve-0096 mean 0.0084, p50 0.0069, p95 0.0119; champion mean 0.0075, p50 0.0064, p95 0.0112.

| Opponent              | rl-improve-0096 | champion       | Difference     |
| --------------------- | --------------- | -------------- | -------------- |
| hunter-replay         | 57.1% +/- 1.1   | 48.1% +/- 1.0  | +9.0% +/- 1.2  |
| fox                   | 67.1% +/- 1.2   | 67.6% +/- 1.2  | -0.5% +/- 1.3  |
| rl-match-nomem        | 69.5% +/- 1.1   | 72.5% +/- 1.1  | -3.0% +/- 1.1  |
| hunter-falta-lover-29 | 70.2% +/- 1.2   | 29.1% +/- 1.2  | +41.0% +/- 1.7 |
| rl-maniac2-mem        | 71.1% +/- 1.1   | 71.9% +/- 1.1  | -0.8% +/- 1.1  |
| rl-straight-2-clutch  | 71.3% +/- 1.1   | 71.0% +/- 1.1  | +0.2% +/- 1.1  |
| comeback              | 71.9% +/- 1.2   | 74.1% +/- 1.1  | -2.2% +/- 1.2  |
| scorekeeper           | 72.0% +/- 1.2   | 76.7% +/- 1.1  | -4.7% +/- 1.1  |
| trapper               | 73.3% +/- 1.3   | 82.4% +/- 1.1  | -9.1% +/- 1.2  |
| straight              | 75.4% +/- 1.2   | 80.7% +/- 1.1  | -5.3% +/- 1.1  |
| odds2-pool-1          | 76.2% +/- 1.1   | 70.7% +/- 1.2  | +5.5% +/- 1.2  |
| caller                | 76.2% +/- 1.2   | 79.3% +/- 1.1  | -3.0% +/- 1.1  |
| heater                | 76.3% +/- 1.2   | 78.2% +/- 1.2  | -1.9% +/- 1.3  |
| sheriff               | 78.4% +/- 1.1   | 81.5% +/- 1.1  | -3.0% +/- 1.0  |
| hunter-falta-lover-30 | 78.8% +/- 1.1   | 26.0% +/- 1.1  | +52.8% +/- 1.6 |
| greedy                | 78.9% +/- 1.1   | 81.1% +/- 1.1  | -2.2% +/- 1.0  |
| mirror                | 79.0% +/- 1.1   | 81.7% +/- 1.1  | -2.7% +/- 1.1  |
| hunter-versus         | 79.1% +/- 1.2   | 70.5% +/- 1.4  | +8.7% +/- 1.3  |
| falta lover           | 80.3% +/- 1.1   | 80.8% +/- 1.1  | -0.4% +/- 0.8  |
| bluffer               | 82.2% +/- 1.1   | 85.3% +/- 1.0  | -3.1% +/- 1.0  |
| shover                | 84.6% +/- 1.0   | 86.8% +/- 1.0  | -2.1% +/- 1.0  |
| chameleon             | 86.9% +/- 1.0   | 90.3% +/- 0.9  | -3.4% +/- 0.9  |
| maniac                | 89.8% +/- 0.9   | 90.1% +/- 0.9  | -0.2% +/- 0.6  |
| thrifty               | 90.0% +/- 0.9   | 91.3% +/- 0.8  | -1.3% +/- 0.8  |
| tidy                  | 91.1% +/- 0.8   | 93.7% +/- 0.7  | -2.5% +/- 0.7  |
| envido lover          | 91.8% +/- 0.8   | 86.9% +/- 1.0  | +4.9% +/- 0.9  |
| random                | 94.0% +/- 0.7   | 94.3% +/- 0.7  | -0.4% +/- 0.8  |
| cautious              | 100.0% +/- 0.0  | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool                  | 79.0% +/- 0.4   | 76.5% +/- 0.4  | +2.5% +/- 0.3  |

## Verdict

Verdict: iterate

better but easier to exploit: 2.5% +/- 0.3 over the pool; the best hunter wins 84.3% against it, 77.4% against the champion. Not promoted.

The gain over the pool comes from the hunters it trained against (+52.8%, +41.0%, +9.0% and +8.7%). Of the other rivals it gains against odds2-pool-1 (+5.5%) and envido lover (+4.9%), and loses against most: -9.1% trapper, -5.3% straight, -4.7% scorekeeper. Later cycles are evaluated without the hunters.
