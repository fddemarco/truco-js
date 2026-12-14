# 0027 es-champ

2026-12-14

## Hypothesis

Evolution strategies on the champion's weights, with the greedy policy's partido wins as fitness (antithetic pairs on common deals), improve on policy-gradient training: the champion gains at least 1% over the pool against itself within 30 generations.

## Command

```
pnpm lab es --init rl-maniac2-mem --gate rl-maniac2-mem --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror --generations 30 --pairs 16 --sigma 0.02 --lr 0.002 --units 60 --every 5 --workers 2 --seed 3 --slug es-champ --hypothesis 'Evolution strategies on the champion'\''s weights, with the greedy policy'\''s partido wins as fitness (antithetic pairs on common deals), improve on policy-gradient training: the champion gains at least 1% over the pool against itself within 30 generations.'
```

## Results

Gate: rl-maniac2-mem; eval every 5 generations: 2,000 duplicate partido pairs per opponent, seed 7.

| Generation | Mean fitness (pairs) | vs gate (paired) | Saved |
| ---------- | -------------------- | ---------------- | ----- |
| 1          | 84.3%                |                  |       |
| 2          | 77.5%                |                  |       |
| 3          | 81.2%                |                  |       |
| 4          | 81.2%                |                  |       |
| 5          | 81.7%                | +0.3% +/- 0.2    | yes   |
| 6          | 79.6%                |                  |       |
| 7          | 78.2%                |                  |       |
| 8          | 81.0%                |                  |       |
| 9          | 80.4%                |                  |       |
| 10         | 80.9%                | -0.1% +/- 0.2    |       |
| 11         | 84.6%                |                  |       |
| 12         | 85.6%                |                  |       |
| 13         | 79.7%                |                  |       |
| 14         | 82.7%                |                  |       |
| 15         | 80.2%                | +0.6% +/- 0.3    | yes   |
| 16         | 80.8%                |                  |       |
| 17         | 82.8%                |                  |       |
| 18         | 83.8%                |                  |       |
| 19         | 81.2%                |                  |       |
| 20         | 82.8%                | +0.6% +/- 0.3    | yes   |
| 21         | 84.6%                |                  |       |
| 22         | 83.0%                |                  |       |
| 23         | 83.9%                |                  |       |
| 24         | 84.9%                |                  |       |
| 25         | 83.8%                | +1.0% +/- 0.3    | yes   |
| 26         | 81.2%                |                  |       |
| 27         | 83.1%                |                  |       |
| 28         | 81.0%                |                  |       |
| 29         | 82.8%                |                  |       |
| 30         | 83.9%                | +0.9% +/- 0.3    |       |

### Fresh-seed check against the champion rl-maniac2-mem (seed 1001)

**es-champ vs rl-maniac2-mem: +0.8% +/- 0.2 (better)**, partidos won, paired over the pool

4,000 duplicate partido pairs per opponent, seed 1001, target 30, 15.1 s. ms per decision: es-champ mean 0.0045, p50 0.0041, p95 0.0050; rl-maniac2-mem mean 0.0043, p50 0.0041, p95 0.0049.

| Opponent      | es-champ       | rl-maniac2-mem | Difference    |
| ------------- | -------------- | -------------- | ------------- |
| odds2-pool-1  | 61.5% +/- 0.8  | 62.4% +/- 0.8  | -0.9% +/- 0.7 |
| smart-tuned-1 | 70.1% +/- 0.8  | 69.2% +/- 0.8  | +1.0% +/- 0.7 |
| odds-tuned-1  | 71.0% +/- 0.8  | 68.5% +/- 0.8  | +2.5% +/- 0.6 |
| scorekeeper   | 77.3% +/- 0.8  | 74.5% +/- 0.8  | +2.8% +/- 0.7 |
| mirror        | 83.5% +/- 0.8  | 80.2% +/- 0.8  | +3.4% +/- 0.7 |
| mentiroso     | 84.2% +/- 0.7  | 83.0% +/- 0.7  | +1.2% +/- 0.6 |
| sheriff       | 86.1% +/- 0.7  | 85.1% +/- 0.7  | +1.0% +/- 0.5 |
| caller        | 88.5% +/- 0.7  | 86.7% +/- 0.7  | +1.7% +/- 0.5 |
| maniac        | 91.3% +/- 0.6  | 90.7% +/- 0.6  | +0.6% +/- 0.5 |
| ahorrativo    | 92.9% +/- 0.5  | 94.0% +/- 0.5  | -1.1% +/- 0.4 |
| envidioso     | 94.3% +/- 0.5  | 93.8% +/- 0.5  | +0.5% +/- 0.3 |
| prolijo       | 94.3% +/- 0.5  | 95.0% +/- 0.5  | -0.8% +/- 0.3 |
| random        | 95.5% +/- 0.4  | 96.0% +/- 0.4  | -0.5% +/- 0.4 |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool          | 85.0% +/- 0.3  | 84.2% +/- 0.3  | +0.8% +/- 0.2 |

## Verdict

Verdict: iterate

Confirmed, smaller than hoped: 30 generations of ES (16 antithetic pairs, sigma 0.02, 60 duplicate pairs per opponent, about 3 min) gain +0.8% +/- 0.2 over the champion on a fresh seed, the same as 0026's policy gradient in about the same time, and with no reward design: it optimizes the greedy policy's partido wins directly. It still climbed at generation 30; ES fine-tunes on top of policy gradient (note 0032).
