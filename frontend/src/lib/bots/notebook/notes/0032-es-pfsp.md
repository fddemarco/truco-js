# 0032 es-pfsp

2026-12-14

## Hypothesis

ES stacks on policy gradient: 30 generations from rl-pfsp gain at least 0.5% over it on a fresh seed, as note 0027 gained over the previous champion.

## Command

```
pnpm lab es --init rl-pfsp --gate rl-pfsp --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror --generations 30 --pairs 16 --sigma 0.02 --lr 0.002 --units 60 --every 10 --workers 2 --seed 32 --slug es-pfsp --hypothesis 'ES stacks on policy gradient: 30 generations from rl-pfsp gain at least 0.5% over it on a fresh seed, as note 0027 gained over the previous champion.'
```

## Results

Gate: rl-pfsp; eval every 10 generations: 2,000 duplicate partido pairs per opponent, seed 7.

| Generation | Mean fitness (pairs) | vs gate (paired) | Saved |
| ---------- | -------------------- | ---------------- | ----- |
| 1          | 81.0%                |                  |       |
| 2          | 83.3%                |                  |       |
| 3          | 82.6%                |                  |       |
| 4          | 82.3%                |                  |       |
| 5          | 79.3%                |                  |       |
| 6          | 84.6%                |                  |       |
| 7          | 82.5%                |                  |       |
| 8          | 83.5%                |                  |       |
| 9          | 82.5%                |                  |       |
| 10         | 84.9%                | +0.1% +/- 0.2    | yes   |
| 11         | 83.5%                |                  |       |
| 12         | 83.1%                |                  |       |
| 13         | 82.4%                |                  |       |
| 14         | 82.6%                |                  |       |
| 15         | 82.8%                |                  |       |
| 16         | 83.8%                |                  |       |
| 17         | 83.4%                |                  |       |
| 18         | 82.9%                |                  |       |
| 19         | 81.9%                |                  |       |
| 20         | 81.5%                | +0.1% +/- 0.3    |       |
| 21         | 85.1%                |                  |       |
| 22         | 82.7%                |                  |       |
| 23         | 83.2%                |                  |       |
| 24         | 79.9%                |                  |       |
| 25         | 82.0%                |                  |       |
| 26         | 82.9%                |                  |       |
| 27         | 84.1%                |                  |       |
| 28         | 84.7%                |                  |       |
| 29         | 84.2%                |                  |       |
| 30         | 83.2%                | +0.4% +/- 0.3    | yes   |

### Fresh-seed check against rl-pfsp (seed 1001)

**es-pfsp vs rl-pfsp: +0.5% +/- 0.2 (better)**, partidos won, paired over the pool

4,000 duplicate partido pairs per opponent, seed 1001, target 30, 23.7 s. ms per decision: es-pfsp mean 0.0071, p50 0.0042, p95 0.0051; rl-pfsp mean 0.0073, p50 0.0042, p95 0.0051.

| Opponent      | es-pfsp        | rl-pfsp        | Difference    |
| ------------- | -------------- | -------------- | ------------- |
| odds2-pool-1  | 66.4% +/- 0.8  | 66.5% +/- 0.8  | -0.1% +/- 0.7 |
| odds-tuned-1  | 73.8% +/- 0.8  | 72.1% +/- 0.8  | +1.6% +/- 0.7 |
| scorekeeper   | 77.9% +/- 0.8  | 78.8% +/- 0.8  | -0.9% +/- 0.6 |
| smart-tuned-1 | 80.9% +/- 0.8  | 76.3% +/- 0.8  | +4.6% +/- 0.7 |
| mentiroso     | 83.2% +/- 0.7  | 80.7% +/- 0.8  | +2.5% +/- 0.6 |
| mirror        | 83.6% +/- 0.7  | 84.2% +/- 0.7  | -0.6% +/- 0.6 |
| sheriff       | 85.0% +/- 0.7  | 84.2% +/- 0.7  | +0.9% +/- 0.5 |
| caller        | 86.7% +/- 0.7  | 87.0% +/- 0.7  | -0.3% +/- 0.4 |
| maniac        | 87.9% +/- 0.7  | 90.5% +/- 0.6  | -2.5% +/- 0.5 |
| ahorrativo    | 90.5% +/- 0.6  | 88.6% +/- 0.7  | +1.9% +/- 0.4 |
| envidioso     | 93.4% +/- 0.5  | 93.8% +/- 0.5  | -0.5% +/- 0.4 |
| random        | 93.5% +/- 0.5  | 94.4% +/- 0.5  | -0.8% +/- 0.5 |
| prolijo       | 93.9% +/- 0.5  | 92.7% +/- 0.6  | +1.1% +/- 0.4 |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool          | 85.5% +/- 0.3  | 85.0% +/- 0.4  | +0.5% +/- 0.2 |

## Verdict

Verdict: keep

Confirmed: ES stacks on policy gradient. 30 generations from rl-pfsp gain +0.5% +/- 0.2 over it on a fresh seed (about +1.3% over rl-maniac2-mem). The two optimizers find different improvements: the policy gradient trains a stochastic policy on a reward, ES polishes the greedy policy on the real metric.
