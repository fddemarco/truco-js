# 0063 lock-champ

2026-12-16

## Hypothesis

An exact card-play solver on top of the champion (lock: raise sure wins, stop paying to see sure losses, once the rival hides at most two cards) beats the champion over the pool, new sparring bots included, by >= 1% of partidos at p95 < 20 ms

## Command

```
pnpm lab eval lock-champ --vs champion --hypothesis 'An exact card-play solver on top of the champion (lock: raise sure wins, stop paying to see sure losses, once the rival hides at most two cards) beats the champion over the pool, new sparring bots included, by >= 1% of partidos at p95 < 20 ms' --slug lock-champ
```

## Results

**lock-champ vs champion: +0.5% +/- 0.1 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1, target 30, 795.4 s. ms per decision: lock-champ mean 0.5891, p50 0.0207, p95 3.2062; champion mean 0.0070, p50 0.0058, p95 0.0104.

| Opponent         | lock-champ     | champion       | Difference    |
| ---------------- | -------------- | -------------- | ------------- |
| rl-partido-nomem | 53.5% +/- 0.9  | 52.3% +/- 0.8  | +1.1% +/- 0.6 |
| pimc-cards       | 56.5% +/- 1.3  | 55.7% +/- 1.3  | +0.7% +/- 0.7 |
| odds2-pool-1     | 63.1% +/- 1.1  | 63.4% +/- 1.1  | -0.3% +/- 0.6 |
| odds-tuned-1     | 70.0% +/- 1.1  | 69.0% +/- 1.1  | +1.0% +/- 0.5 |
| smart-tuned-1    | 72.0% +/- 1.2  | 70.3% +/- 1.2  | +1.6% +/- 0.6 |
| scorekeeper      | 75.5% +/- 1.1  | 74.5% +/- 1.1  | +0.9% +/- 0.5 |
| mirror           | 81.3% +/- 1.1  | 80.2% +/- 1.1  | +1.1% +/- 0.5 |
| trampero         | 81.4% +/- 1.1  | 80.9% +/- 1.1  | +0.5% +/- 0.2 |
| mentiroso        | 84.1% +/- 1.0  | 83.2% +/- 1.0  | +0.9% +/- 0.5 |
| sheriff          | 86.5% +/- 1.0  | 85.9% +/- 1.0  | +0.6% +/- 0.2 |
| calculista       | 86.8% +/- 1.0  | 86.5% +/- 1.0  | +0.3% +/- 0.3 |
| caller           | 87.9% +/- 1.0  | 86.9% +/- 1.0  | +0.9% +/- 0.3 |
| shover           | 88.1% +/- 0.9  | 88.2% +/- 0.9  | -0.1% +/- 0.1 |
| maniac           | 90.8% +/- 0.9  | 90.5% +/- 0.9  | +0.3% +/- 0.2 |
| camaleon         | 92.6% +/- 0.8  | 92.3% +/- 0.8  | +0.3% +/- 0.2 |
| ahorrativo       | 94.2% +/- 0.7  | 94.1% +/- 0.7  | +0.0% +/- 0.0 |
| envidioso        | 94.4% +/- 0.7  | 94.4% +/- 0.7  | 0.0% +/- 0.0  |
| prolijo          | 95.3% +/- 0.6  | 95.3% +/- 0.6  | 0.0% +/- 0.0  |
| random           | 96.6% +/- 0.6  | 96.5% +/- 0.6  | +0.1% +/- 0.2 |
| cauteloso        | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool             | 82.5% +/- 0.5  | 82.0% +/- 0.4  | +0.5% +/- 0.1 |

## Verdict

Verdict: keep

Clear of 0 but under the hypothesis: +0.5% +/- 0.1 of partidos over the pool (20 bots, new sparring partners included), better or level against 18 of 19, -0.3% +/- 0.6 vs odds2-pool-1; p95 3.2 ms. Sure wins and sure losses are rare enough that the gain is small but free.
