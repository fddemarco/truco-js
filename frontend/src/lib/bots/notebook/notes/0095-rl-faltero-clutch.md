# 0095 rl-faltero-clutch

2026-12-21

## Hypothesis

rl-faltero (note 0092) with clutch keeps at least note 0091's +2.0% over the champion on fresh deals, over the same pool, without faltero or the hunters: closing the falta hole didn't cost the rest.

## Command

```
pnpm lab eval rl-faltero-clutch --vs champion --workers 3 --ladder 2000 --pool random,prolijo,envidioso,cauteloso,mentiroso,ahorrativo,caller,sheriff,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador,remador,codicioso,zorro,odds-tuned-1,odds2-pool-1,rl-partido-nomem,rl-maniac2-mem --slug rl-faltero-clutch --hypothesis 'rl-faltero (note 0092) with clutch keeps at least note 0091'\''s +2.0% over the champion on fresh deals, over the same pool, without faltero or the hunters: closing the falta hole didn'\''t cost the rest.'
```

## Results

**rl-faltero-clutch vs champion: +0.7% +/- 0.4 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1, target 30, 45.5 s. ms per decision: rl-faltero-clutch mean 0.0111, p50 0.0066, p95 0.0116; champion mean 0.0078, p50 0.0064, p95 0.0106.

| Opponent         | rl-faltero-clutch | champion       | Difference     |
| ---------------- | ----------------- | -------------- | -------------- |
| zorro            | 67.4% +/- 1.2     | 66.5% +/- 1.2  | +0.9% +/- 1.4  |
| odds2-pool-1     | 70.8% +/- 1.2     | 66.6% +/- 1.1  | +4.2% +/- 1.2  |
| rl-maniac2-mem   | 71.8% +/- 1.1     | 54.4% +/- 0.8  | +17.4% +/- 1.3 |
| odds-tuned-1     | 72.2% +/- 1.1     | 72.0% +/- 1.1  | +0.1% +/- 1.2  |
| rl-partido-nomem | 72.4% +/- 1.1     | 55.1% +/- 0.9  | +17.3% +/- 1.3 |
| remador          | 73.4% +/- 1.1     | 76.4% +/- 1.1  | -3.0% +/- 1.3  |
| scorekeeper      | 76.4% +/- 1.1     | 77.0% +/- 1.1  | -0.5% +/- 1.2  |
| calentador       | 78.3% +/- 1.1     | 68.7% +/- 1.2  | +9.7% +/- 1.3  |
| codicioso        | 79.9% +/- 1.1     | 81.8% +/- 1.1  | -1.9% +/- 1.1  |
| caller           | 80.3% +/- 1.1     | 87.5% +/- 1.0  | -7.2% +/- 1.1  |
| mirror           | 81.0% +/- 1.1     | 82.7% +/- 1.1  | -1.7% +/- 1.2  |
| derecho          | 81.4% +/- 1.1     | 78.0% +/- 1.1  | +3.4% +/- 1.2  |
| sheriff          | 81.8% +/- 1.1     | 86.5% +/- 1.0  | -4.7% +/- 1.0  |
| trampero         | 82.7% +/- 1.1     | 82.0% +/- 1.1  | +0.7% +/- 1.2  |
| mentiroso        | 84.0% +/- 1.1     | 84.4% +/- 1.0  | -0.4% +/- 1.1  |
| shover           | 86.9% +/- 1.0     | 89.1% +/- 0.9  | -2.2% +/- 1.0  |
| envidioso        | 87.1% +/- 1.0     | 94.5% +/- 0.7  | -7.4% +/- 0.9  |
| camaleon         | 90.1% +/- 0.9     | 91.7% +/- 0.8  | -1.6% +/- 0.9  |
| maniac           | 90.5% +/- 0.9     | 90.2% +/- 0.9  | +0.4% +/- 1.1  |
| ahorrativo       | 92.1% +/- 0.8     | 94.8% +/- 0.7  | -2.6% +/- 0.8  |
| prolijo          | 93.6% +/- 0.7     | 95.9% +/- 0.6  | -2.3% +/- 0.7  |
| random           | 94.9% +/- 0.7     | 97.0% +/- 0.5  | -2.1% +/- 0.8  |
| cauteloso        | 100.0% +/- 0.0    | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool             | 82.1% +/- 0.5     | 81.4% +/- 0.4  | +0.7% +/- 0.4  |

## Verdict

Verdict: iterate

Refuted: +0.7% +/- 0.4 over the pool without faltero or the hunters, below note 0091's +2.0%. +17% against the two rl bots, +9.7% against calentador; -7.4% envidioso, -7.2% caller, -4.7% sheriff, -3.0% remador. Promoted: still ahead of the champion over the pool, 73% head to head, and the best hunter found wins 78.3% against its round 10 version (notes 0093, 0094) where the champion's wins 95.9%.
