# 0065 lock-cards-champ

2026-12-16

## Hypothesis

Letting the exact solver also pick every solvable card (lock with cards: 1) on top of the champion beats the champion over the pool by more than lock alone did (note 0063: +0.5%), at p95 < 20 ms

## Command

```
pnpm lab eval lock-cards-champ --vs champion --ladder 1000,4000 --hypothesis 'Letting the exact solver also pick every solvable card (lock with cards: 1) on top of the champion beats the champion over the pool by more than lock alone did (note 0063: +0.5%), at p95 < 20 ms' --slug lock-cards-champ
```

## Results

**lock-cards-champ vs champion: +0.8% +/- 0.2 (better)**, partidos won, paired over the pool

1,000 duplicate partido pairs per opponent, seed 1, target 30, 683.1 s. ms per decision: lock-cards-champ mean 1.1511, p50 0.0282, p95 7.0347; champion mean 0.0061, p50 0.0055, p95 0.0085.

| Opponent         | lock-cards-champ | champion       | Difference    |
| ---------------- | ---------------- | -------------- | ------------- |
| rl-partido-nomem | 53.4% +/- 1.3    | 52.9% +/- 1.2  | +0.5% +/- 1.1 |
| pimc-cards       | 61.5% +/- 1.7    | 55.5% +/- 1.8  | +6.0% +/- 1.6 |
| odds2-pool-1     | 63.7% +/- 1.5    | 63.5% +/- 1.5  | +0.1% +/- 1.1 |
| odds-tuned-1     | 70.9% +/- 1.6    | 68.8% +/- 1.6  | +2.1% +/- 1.1 |
| smart-tuned-1    | 72.7% +/- 1.6    | 71.0% +/- 1.6  | +1.7% +/- 1.0 |
| scorekeeper      | 76.3% +/- 1.6    | 74.0% +/- 1.6  | +2.3% +/- 1.0 |
| trampero         | 78.8% +/- 1.6    | 81.2% +/- 1.5  | -2.3% +/- 0.8 |
| mirror           | 82.0% +/- 1.5    | 80.7% +/- 1.5  | +1.3% +/- 0.8 |
| mentiroso        | 83.5% +/- 1.5    | 83.5% +/- 1.5  | -0.1% +/- 1.1 |
| calculista       | 87.1% +/- 1.4    | 86.8% +/- 1.4  | +0.4% +/- 0.7 |
| sheriff          | 87.2% +/- 1.4    | 85.7% +/- 1.4  | +1.6% +/- 0.7 |
| shover           | 88.5% +/- 1.3    | 88.5% +/- 1.3  | -0.1% +/- 0.3 |
| caller           | 89.5% +/- 1.3    | 87.1% +/- 1.4  | +2.3% +/- 0.8 |
| maniac           | 90.7% +/- 1.2    | 90.1% +/- 1.3  | +0.6% +/- 0.6 |
| camaleon         | 92.0% +/- 1.1    | 92.8% +/- 1.1  | -0.9% +/- 0.7 |
| envidioso        | 94.5% +/- 1.0    | 94.5% +/- 1.0  | 0.0% +/- 0.0  |
| ahorrativo       | 94.6% +/- 1.0    | 94.5% +/- 1.0  | +0.1% +/- 0.1 |
| prolijo          | 95.8% +/- 0.9    | 95.7% +/- 0.9  | +0.1% +/- 0.1 |
| random           | 96.4% +/- 0.8    | 96.3% +/- 0.8  | +0.1% +/- 0.5 |
| cauteloso        | 100.0% +/- 0.0   | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool             | 82.9% +/- 0.6    | 82.2% +/- 0.6  | +0.8% +/- 0.2 |

## Verdict

Verdict: keep

Clear of 0: +0.8% +/- 0.2 of partidos over the pool (1,000 pairs per opponent; lock alone gave +0.5%), +6.0% +/- 1.6 against pimc-cards and +1.6-2.3% against odds-tuned-1, smart-tuned-1, scorekeeper, sheriff and caller, but -2.3% +/- 0.8 against trampero and -0.9% +/- 0.7 against camaleon: the minimax card choice assumes a rival who sees my cards, which an inverted singer punishes. p95 7.0 ms. Not promoted yet: a hunter can't train against it at this speed (about 200x slower per decision than the champion), so its exploitability is unmeasured.
