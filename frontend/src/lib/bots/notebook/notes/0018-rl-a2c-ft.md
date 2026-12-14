# 0018 rl-a2c-ft

2026-12-14

## Hypothesis

Continuing note 0015's best (iteration 40) at a third of the learning rate passes odds2-pool-1 (paired diff > 0 at the gate) within 5M more manos, and a fresh-seed check confirms it.

## Command

```
pnpm lab rl --iterations 25 --updates 50 --batch 4000 --lr 0.001 --init /tmp/scratch/rl-a2c-40.json --seed 4 --workers 2 --slug rl-a2c-ft --hypothesis 'Continuing note 0015'\''s best (iteration 40) at a third of the learning rate passes odds2-pool-1 (paired diff > 0 at the gate) within 5M more manos, and a fresh-seed check confirms it.'
```

## Results

Gate: odds2-pool-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 200,000       | 0.153       | 0.21    | 72.9%             | -6.3% +/- 0.8    | yes (league 1) |
| 2         | 400,000       | 0.094       | 0.20    | 76.8%             | -2.4% +/- 0.8    | yes (league 2) |
| 3         | 600,000       | 0.088       | 0.19    | 74.8%             | -4.4% +/- 0.8    | no             |
| 4         | 800,000       | 0.089       | 0.20    | 78.1%             | -1.1% +/- 0.7    | yes (league 3) |
| 5         | 1,000,000     | 0.087       | 0.20    | 75.9%             | -3.4% +/- 0.8    | no             |
| 6         | 1,200,000     | 0.093       | 0.20    | 75.4%             | -3.8% +/- 0.8    | no             |
| 7         | 1,400,000     | 0.087       | 0.20    | 76.3%             | -3.0% +/- 0.7    | no             |
| 8         | 1,600,000     | 0.089       | 0.20    | 76.9%             | -2.3% +/- 0.7    | no             |
| 9         | 1,800,000     | 0.087       | 0.20    | 76.7%             | -2.5% +/- 0.7    | no             |
| 10        | 2,000,000     | 0.087       | 0.20    | 76.5%             | -2.7% +/- 0.7    | no             |
| 11        | 2,200,000     | 0.090       | 0.20    | 76.0%             | -3.3% +/- 0.8    | no             |
| 12        | 2,400,000     | 0.090       | 0.19    | 76.5%             | -2.8% +/- 0.7    | no             |
| 13        | 2,600,000     | 0.092       | 0.19    | 74.4%             | -4.9% +/- 0.8    | no             |
| 14        | 2,800,000     | 0.090       | 0.19    | 76.2%             | -3.1% +/- 0.8    | no             |
| 15        | 3,000,000     | 0.092       | 0.19    | 75.5%             | -3.7% +/- 0.8    | no             |
| 16        | 3,200,000     | 0.095       | 0.18    | 75.6%             | -3.7% +/- 0.8    | no             |
| 17        | 3,400,000     | 0.092       | 0.16    | 76.1%             | -3.1% +/- 0.8    | no             |
| 18        | 3,600,000     | 0.097       | 0.17    | 74.8%             | -4.4% +/- 0.8    | no             |
| 19        | 3,800,000     | 0.100       | 0.17    | 77.1%             | -2.2% +/- 0.8    | no             |
| 20        | 4,000,000     | 0.100       | 0.17    | 76.0%             | -3.2% +/- 0.8    | no             |
| 21        | 4,200,000     | 0.098       | 0.17    | 77.0%             | -2.2% +/- 0.7    | no             |
| 22        | 4,400,000     | 0.095       | 0.18    | 75.9%             | -3.4% +/- 0.8    | no             |
| 23        | 4,600,000     | 0.100       | 0.18    | 76.9%             | -2.3% +/- 0.7    | no             |
| 24        | 4,800,000     | 0.099       | 0.17    | 76.0%             | -3.2% +/- 0.8    | no             |
| 25        | 5,000,000     | 0.100       | 0.18    | 77.3%             | -1.9% +/- 0.7    | no             |

### Fresh-seed check of the saved best (seed 1001, held-out cauteloso, ahorrativo and random added)

**rl-a2c-ft vs odds2-pool-1: -3.8% +/- 0.7 (worse)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 6.0 s. ms per decision: rl-a2c-ft mean 0.0043, p50 0.0038, p95 0.0048; odds2-pool-1 mean 0.0010, p50 0.0008, p95 0.0015.

| Opponent      | rl-a2c-ft      | odds2-pool-1   | Difference     |
| ------------- | -------------- | -------------- | -------------- |
| odds-tuned-1  | 68.5% +/- 1.1  | 65.4% +/- 1.1  | +3.0% +/- 1.3  |
| smart-tuned-1 | 69.3% +/- 1.1  | 72.0% +/- 1.1  | -2.8% +/- 1.4  |
| ahorrativo    | 78.7% +/- 1.1  | 89.0% +/- 0.9  | -10.3% +/- 1.3 |
| sheriff       | 79.7% +/- 1.1  | 86.2% +/- 1.0  | -6.5% +/- 1.2  |
| mentiroso     | 80.2% +/- 1.1  | 85.9% +/- 1.0  | -5.8% +/- 1.3  |
| caller        | 84.5% +/- 1.0  | 90.5% +/- 0.9  | -6.0% +/- 1.1  |
| prolijo       | 84.9% +/- 1.0  | 94.7% +/- 0.7  | -9.8% +/- 1.1  |
| envidioso     | 90.8% +/- 0.8  | 90.3% +/- 0.9  | +0.4% +/- 1.1  |
| random        | 93.2% +/- 0.8  | 93.2% +/- 0.8  | 0.0% +/- 1.0   |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool          | 83.0% +/- 0.6  | 86.7% +/- 0.5  | -3.8% +/- 0.7  |

The same check for note 0017's best: **rl-partido vs odds2-pool-1: -3.6% +/- 0.6**.

Head to head (seed 1001, 2,000 pairs): rl-a2c-ft wins 66.0% +/- 1.2 against odds2-pool-1 and 68.5% +/- 1.1 against odds-tuned-1.

## Verdict

Verdict: iterate

Refuted over the pool, but the best RL policy yet: its gate best (-1.1%) was selection luck, and on a fresh seed it is -3.8% +/- 0.7 behind odds2-pool-1 over the pool (rl-partido -3.6%). Yet it beats odds2-pool-1 head to head, 66.0% +/- 1.2, and odds-tuned-1 68.5%: self-play and the league taught it to beat strong singers, while it loses to the simple ones (ahorrativo -10.3%, prolijo -9.8%, sheriff -6.5%). Next: more manos against the pool (note 0020).
