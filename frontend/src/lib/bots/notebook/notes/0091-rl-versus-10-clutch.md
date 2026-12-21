# 0091 rl-versus-10-clutch

2026-12-21

## Hypothesis

rl-versus at round 10 (note 0087) with clutch beats the champion over the pool on fresh deals by at least 1%, remador, codicioso and zorro included, which it never trained against.

## Command

```
pnpm lab eval rl-versus-10-clutch --vs champion --workers 2 --ladder 2000 --pool random,prolijo,envidioso,cauteloso,mentiroso,ahorrativo,caller,sheriff,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador,remador,codicioso,zorro,odds-tuned-1,odds2-pool-1,rl-partido-nomem,rl-maniac2-mem --slug rl-versus-10-clutch --hypothesis 'rl-versus at round 10 (note 0087) with clutch beats the champion over the pool on fresh deals by at least 1%, remador, codicioso and zorro included, which it never trained against.'
```

## Results

**rl-versus-10-clutch vs champion: +2.0% +/- 0.2 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1, target 30, 52.6 s. ms per decision: rl-versus-10-clutch mean 0.0076, p50 0.0065, p95 0.0112; champion mean 0.0074, p50 0.0064, p95 0.0111.

| Opponent         | rl-versus-10-clutch | champion       | Difference    |
| ---------------- | ------------------- | -------------- | ------------- |
| rl-maniac2-mem   | 60.9% +/- 1.0       | 54.4% +/- 0.8  | +6.5% +/- 1.1 |
| rl-partido-nomem | 62.0% +/- 1.0       | 55.1% +/- 0.9  | +6.9% +/- 1.0 |
| zorro            | 69.0% +/- 1.2       | 66.5% +/- 1.2  | +2.5% +/- 1.1 |
| odds2-pool-1     | 69.2% +/- 1.1       | 66.6% +/- 1.1  | +2.5% +/- 1.0 |
| odds-tuned-1     | 73.2% +/- 1.1       | 72.0% +/- 1.1  | +1.1% +/- 0.8 |
| calentador       | 76.1% +/- 1.2       | 68.7% +/- 1.2  | +7.5% +/- 1.1 |
| remador          | 78.3% +/- 1.1       | 76.4% +/- 1.1  | +1.9% +/- 1.0 |
| scorekeeper      | 79.3% +/- 1.1       | 77.0% +/- 1.1  | +2.4% +/- 0.9 |
| derecho          | 82.0% +/- 1.1       | 78.0% +/- 1.1  | +3.9% +/- 1.0 |
| trampero         | 83.5% +/- 1.1       | 82.0% +/- 1.1  | +1.5% +/- 1.0 |
| codicioso        | 84.2% +/- 1.0       | 81.8% +/- 1.1  | +2.3% +/- 0.8 |
| mirror           | 84.9% +/- 1.0       | 82.7% +/- 1.1  | +2.2% +/- 0.9 |
| sheriff          | 86.3% +/- 1.0       | 86.5% +/- 1.0  | -0.3% +/- 0.7 |
| caller           | 88.0% +/- 0.9       | 87.5% +/- 1.0  | +0.5% +/- 0.7 |
| mentiroso        | 88.2% +/- 0.9       | 84.4% +/- 1.0  | +3.8% +/- 0.9 |
| maniac           | 89.9% +/- 0.9       | 90.2% +/- 0.9  | -0.3% +/- 0.8 |
| shover           | 90.4% +/- 0.9       | 89.1% +/- 0.9  | +1.3% +/- 0.7 |
| camaleon         | 91.3% +/- 0.9       | 91.7% +/- 0.8  | -0.4% +/- 0.7 |
| ahorrativo       | 94.0% +/- 0.7       | 94.8% +/- 0.7  | -0.7% +/- 0.5 |
| envidioso        | 95.0% +/- 0.7       | 94.5% +/- 0.7  | +0.5% +/- 0.5 |
| prolijo          | 95.2% +/- 0.6       | 95.9% +/- 0.6  | -0.7% +/- 0.5 |
| random           | 96.9% +/- 0.5       | 97.0% +/- 0.5  | -0.1% +/- 0.5 |
| cauteloso        | 100.0% +/- 0.0      | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool             | 83.4% +/- 0.4       | 81.4% +/- 0.4  | +2.0% +/- 0.2 |

## Verdict

Verdict: keep

Confirmed: +2.0% +/- 0.2 over the pool (81.4% to 83.4%), +2.5%, +1.9% and +2.3% against zorro, remador and codicioso, which it never trained against. No opponent is clearly worse by more than 0.7%. Exploitability in note 0090.
