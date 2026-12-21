# 0088 rl-replay-2-clutch

2026-12-21

## Hypothesis

rl-replay-2 (note 0086) with clutch beats the champion over the pool on fresh deals, remador, codicioso and zorro included, which it never trained against.

## Command

```
pnpm lab eval rl-replay-2-clutch --vs champion --workers 3 --ladder 2000 --pool random,prolijo,envidioso,cauteloso,mentiroso,ahorrativo,caller,sheriff,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador,remador,codicioso,zorro,odds-tuned-1,odds2-pool-1,rl-partido-nomem,rl-maniac2-mem --slug rl-replay-2-clutch --hypothesis 'rl-replay-2 (note 0086) with clutch beats the champion over the pool on fresh deals, remador, codicioso and zorro included, which it never trained against.'
```

## Results

**rl-replay-2-clutch vs champion: +0.9% +/- 0.4 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1, target 30, 32.8 s. ms per decision: rl-replay-2-clutch mean 0.0079, p50 0.0064, p95 0.0112; champion mean 0.0074, p50 0.0063, p95 0.0109.

| Opponent         | rl-replay-2-clutch | champion       | Difference     |
| ---------------- | ------------------ | -------------- | -------------- |
| rl-maniac2-mem   | 64.8% +/- 1.1      | 54.4% +/- 0.8  | +10.4% +/- 1.2 |
| rl-partido-nomem | 66.2% +/- 1.1      | 55.1% +/- 0.9  | +11.1% +/- 1.2 |
| odds2-pool-1     | 68.8% +/- 1.2      | 66.6% +/- 1.1  | +2.2% +/- 1.2  |
| odds-tuned-1     | 71.5% +/- 1.1      | 72.0% +/- 1.1  | -0.5% +/- 1.1  |
| zorro            | 72.5% +/- 1.2      | 66.5% +/- 1.2  | +5.9% +/- 1.3  |
| calentador       | 76.8% +/- 1.2      | 68.7% +/- 1.2  | +8.2% +/- 1.3  |
| scorekeeper      | 78.4% +/- 1.1      | 77.0% +/- 1.1  | +1.4% +/- 1.1  |
| remador          | 79.7% +/- 1.1      | 76.4% +/- 1.1  | +3.3% +/- 1.2  |
| derecho          | 80.7% +/- 1.1      | 78.0% +/- 1.1  | +2.6% +/- 1.2  |
| trampero         | 83.0% +/- 1.1      | 82.0% +/- 1.1  | +1.0% +/- 1.1  |
| codicioso        | 83.7% +/- 1.0      | 81.8% +/- 1.1  | +1.9% +/- 1.1  |
| shover           | 83.8% +/- 1.0      | 89.1% +/- 0.9  | -5.3% +/- 1.0  |
| sheriff          | 83.9% +/- 1.0      | 86.5% +/- 1.0  | -2.6% +/- 1.0  |
| mirror           | 84.2% +/- 1.0      | 82.7% +/- 1.1  | +1.5% +/- 1.1  |
| mentiroso        | 85.5% +/- 1.0      | 84.4% +/- 1.0  | +1.1% +/- 1.1  |
| ahorrativo       | 85.8% +/- 1.0      | 94.8% +/- 0.7  | -8.9% +/- 0.9  |
| caller           | 86.2% +/- 1.0      | 87.5% +/- 1.0  | -1.3% +/- 1.1  |
| prolijo          | 88.7% +/- 0.9      | 95.9% +/- 0.6  | -7.2% +/- 0.9  |
| maniac           | 91.2% +/- 0.9      | 90.2% +/- 0.9  | +1.0% +/- 1.1  |
| envidioso        | 91.3% +/- 0.8      | 94.5% +/- 0.7  | -3.2% +/- 0.9  |
| camaleon         | 92.0% +/- 0.8      | 91.7% +/- 0.8  | +0.3% +/- 0.9  |
| random           | 95.0% +/- 0.7      | 97.0% +/- 0.5  | -2.1% +/- 0.7  |
| cauteloso        | 100.0% +/- 0.0     | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool             | 82.3% +/- 0.5      | 81.4% +/- 0.4  | +0.9% +/- 0.4  |

## Verdict

Verdict: keep

Confirmed: +0.9% +/- 0.4 over the pool (81.4% to 82.3%), remador, codicioso and zorro included. It gains most against the strong bots (+10.4% and +11.1% against rl-maniac2-mem and rl-partido-nomem, +8.2% against calentador) and loses against the weak ones (-8.9% ahorrativo, -7.2% prolijo, -5.3% shover). Exploitability in note 0089, whose hypothesis calls this note 0087.
