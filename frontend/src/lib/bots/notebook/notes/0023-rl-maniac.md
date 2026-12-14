# 0023 rl-maniac

2026-12-14

## Hypothesis

Adding maniac, scorekeeper and mirror to the training pool (whole partidos, warm start from the champion rl-partido-nomem) lifts the champion's 72.7% against maniac by at least 5 points on a fresh seed, without losing more than 0.5% over the rest of the pool.

## Command

```
pnpm lab rl --iterations 20 --updates 30 --batch 400 --partidos 1 --init rl-partido-nomem --lr 0.001 --ema 0.98 --seed 23 --slug rl-maniac --hypothesis 'Adding maniac, scorekeeper and mirror to the training pool (whole partidos, warm start from the champion rl-partido-nomem) lifts the champion'\''s 72.7% against maniac by at least 5 points on a fresh seed, without losing more than 0.5% over the rest of the pool.'
```

## Results

Gate: odds2-pool-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 128,913       | 0.286       | 0.23    | 81.0%             | +1.8% +/- 0.5    | yes (league 1) |
| 2         | 266,893       | 0.166       | 0.23    | 81.1%             | +1.9% +/- 0.5    | yes (league 2) |
| 3         | 412,362       | 0.176       | 0.22    | 80.9%             | +1.7% +/- 0.5    | no             |
| 4         | 557,626       | 0.153       | 0.23    | 80.8%             | +1.6% +/- 0.5    | no             |
| 5         | 703,173       | 0.165       | 0.23    | 80.8%             | +1.6% +/- 0.5    | no             |
| 6         | 850,114       | 0.161       | 0.23    | 80.8%             | +1.6% +/- 0.5    | no             |
| 7         | 997,879       | 0.142       | 0.24    | 80.4%             | +1.2% +/- 0.5    | no             |
| 8         | 1,143,876     | 0.156       | 0.24    | 80.4%             | +1.2% +/- 0.5    | no             |
| 9         | 1,288,597     | 0.154       | 0.24    | 80.6%             | +1.3% +/- 0.5    | no             |
| 10        | 1,433,462     | 0.162       | 0.24    | 80.4%             | +1.2% +/- 0.5    | no             |
| 11        | 1,577,047     | 0.166       | 0.24    | 80.4%             | +1.2% +/- 0.5    | no             |
| 12        | 1,720,872     | 0.166       | 0.24    | 80.5%             | +1.3% +/- 0.5    | no             |
| 13        | 1,871,073     | 0.168       | 0.23    | 80.3%             | +1.1% +/- 0.5    | no             |
| 14        | 2,017,586     | 0.186       | 0.23    | 80.1%             | +0.8% +/- 0.5    | no             |
| 15        | 2,173,166     | 0.159       | 0.22    | 79.9%             | +0.6% +/- 0.5    | no             |
| 16        | 2,321,773     | 0.151       | 0.22    | 79.6%             | +0.4% +/- 0.5    | no             |
| 17        | 2,475,271     | 0.180       | 0.22    | 79.4%             | +0.1% +/- 0.5    | no             |
| 18        | 2,622,856     | 0.170       | 0.22    | 79.4%             | +0.2% +/- 0.5    | no             |
| 19        | 2,770,083     | 0.151       | 0.22    | 79.5%             | +0.3% +/- 0.5    | no             |
| 20        | 2,919,718     | 0.152       | 0.22    | 79.5%             | +0.3% +/- 0.5    | no             |

### Fresh-seed check of the saved best (iteration 2) against the champion (seed 1001)

**rl-maniac vs rl-partido-nomem: +0.0% +/- 0.1 (no difference larger than 0.01)**, partidos won, paired over the pool

4,000 duplicate partido pairs per opponent, seed 1001, target 30, 13.9 s. ms per decision: rl-maniac mean 0.0040, p50 0.0036, p95 0.0044; rl-partido-nomem mean 0.0039, p50 0.0037, p95 0.0045.

| Opponent      | rl-maniac      | rl-partido-nomem | Difference    |
| ------------- | -------------- | ---------------- | ------------- |
| odds2-pool-1  | 59.0% +/- 0.8  | 61.5% +/- 0.8    | -2.5% +/- 0.5 |
| odds-tuned-1  | 63.5% +/- 0.8  | 65.0% +/- 0.8    | -1.5% +/- 0.5 |
| scorekeeper   | 67.6% +/- 0.8  | 69.2% +/- 0.8    | -1.6% +/- 0.5 |
| maniac        | 74.1% +/- 0.9  | 72.5% +/- 0.9    | +1.6% +/- 0.3 |
| mirror        | 75.8% +/- 0.8  | 76.7% +/- 0.8    | -0.9% +/- 0.5 |
| smart-tuned-1 | 77.2% +/- 0.8  | 73.8% +/- 0.8    | +3.3% +/- 0.5 |
| sheriff       | 84.9% +/- 0.7  | 84.7% +/- 0.7    | +0.2% +/- 0.3 |
| mentiroso     | 85.1% +/- 0.7  | 84.3% +/- 0.7    | +0.8% +/- 0.4 |
| caller        | 86.1% +/- 0.7  | 85.8% +/- 0.7    | +0.3% +/- 0.3 |
| ahorrativo    | 93.7% +/- 0.5  | 93.5% +/- 0.5    | +0.2% +/- 0.2 |
| envidioso     | 94.0% +/- 0.5  | 94.0% +/- 0.5    | +0.0% +/- 0.2 |
| prolijo       | 95.1% +/- 0.5  | 95.0% +/- 0.5    | +0.1% +/- 0.2 |
| random        | 96.1% +/- 0.4  | 96.0% +/- 0.4    | +0.1% +/- 0.3 |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0   | 0.0% +/- 0.0  |
| pool          | 82.3% +/- 0.3  | 82.3% +/- 0.3    | +0.0% +/- 0.1 |

## Verdict

Verdict: iterate

Refuted: against maniac +1.6% +/- 0.3 (72.5% to 74.1%), not 5 points, and the same over the pool (+0.0% +/- 0.1). Maniac was 1 of 11 pool bots, so about 4% of the training partidos, and the gate (odds2-pool-1) picked iteration 2. Next: weight maniac up and gate against the champion itself (notes 0024, 0025).
