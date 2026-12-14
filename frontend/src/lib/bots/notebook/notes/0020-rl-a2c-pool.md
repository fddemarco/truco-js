# 0020 rl-a2c-pool

2026-12-14

## Hypothesis

rl-a2c-ft beats odds2-pool-1 head to head (66.0%) but loses to the simple bots (prolijo -9.8%, ahorrativo -10.3%): training 70% of manos against the pool instead of 40% (less self-play and league) closes the gap over the pool, to within 1% of odds2-pool-1 on a fresh seed.

## Command

```
pnpm lab rl --iterations 15 --updates 50 --batch 4000 --lr 0.001 --ema 0.98 --self 0.15 --league 0.15 --init /tmp/scratch/rl-ft-best2.json --seed 6 --workers 2 --slug rl-a2c-pool --hypothesis 'rl-a2c-ft beats odds2-pool-1 head to head (66.0%) but loses to the simple bots (prolijo -9.8%, ahorrativo -10.3%): training 70% of manos against the pool instead of 40% (less self-play and league) closes the gap over the pool, to within 1% of odds2-pool-1 on a fresh seed.'
```

## Results

Gate: odds2-pool-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 200,000       | 0.192       | 0.21    | 75.4%             | -3.9% +/- 0.7    | yes (league 1) |
| 2         | 400,000       | 0.171       | 0.20    | 73.8%             | -5.5% +/- 0.8    | no             |
| 3         | 600,000       | 0.163       | 0.19    | 73.8%             | -5.5% +/- 0.8    | no             |
| 4         | 800,000       | 0.162       | 0.19    | 74.9%             | -4.3% +/- 0.8    | no             |
| 5         | 1,000,000     | 0.168       | 0.19    | 75.4%             | -3.9% +/- 0.8    | no             |
| 6         | 1,200,000     | 0.167       | 0.18    | 75.3%             | -3.9% +/- 0.8    | no             |
| 7         | 1,400,000     | 0.165       | 0.18    | 75.3%             | -3.9% +/- 0.8    | no             |
| 8         | 1,600,000     | 0.168       | 0.18    | 75.2%             | -4.0% +/- 0.8    | no             |
| 9         | 1,800,000     | 0.164       | 0.18    | 75.8%             | -3.4% +/- 0.8    | yes (league 2) |
| 10        | 2,000,000     | 0.172       | 0.18    | 75.9%             | -3.3% +/- 0.8    | yes (league 3) |
| 11        | 2,200,000     | 0.174       | 0.18    | 76.1%             | -3.1% +/- 0.8    | yes (league 4) |
| 12        | 2,400,000     | 0.178       | 0.18    | 76.4%             | -2.8% +/- 0.8    | yes (league 5) |
| 13        | 2,600,000     | 0.178       | 0.18    | 76.5%             | -2.7% +/- 0.8    | yes (league 6) |
| 14        | 2,800,000     | 0.178       | 0.17    | 76.4%             | -2.8% +/- 0.8    | no             |
| 15        | 3,000,000     | 0.173       | 0.17    | 76.3%             | -2.9% +/- 0.8    | no             |

### Fresh-seed check (seed 1001)

**rl-a2c-pool vs odds2-pool-1: -4.2% +/- 0.7 (worse)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 3.0 s. ms per decision: rl-a2c-pool mean 0.0047, p50 0.0038, p95 0.0059; odds2-pool-1 mean 0.0011, p50 0.0008, p95 0.0016.

| Opponent      | rl-a2c-pool    | odds2-pool-1   | Difference     |
| ------------- | -------------- | -------------- | -------------- |
| odds-tuned-1  | 62.2% +/- 1.1  | 65.4% +/- 1.1  | -3.2% +/- 1.4  |
| sheriff       | 76.7% +/- 1.1  | 86.2% +/- 1.0  | -9.5% +/- 1.3  |
| ahorrativo    | 77.2% +/- 1.1  | 89.0% +/- 0.9  | -11.8% +/- 1.3 |
| smart-tuned-1 | 79.9% +/- 1.1  | 72.0% +/- 1.1  | +7.8% +/- 1.4  |
| caller        | 80.0% +/- 1.1  | 90.5% +/- 0.9  | -10.4% +/- 1.2 |
| prolijo       | 82.3% +/- 1.1  | 94.7% +/- 0.7  | -12.4% +/- 1.2 |
| mentiroso     | 83.6% +/- 1.0  | 85.9% +/- 1.0  | -2.3% +/- 1.3  |
| envidioso     | 90.6% +/- 0.9  | 90.3% +/- 0.9  | +0.3% +/- 1.2  |
| random        | 92.8% +/- 0.8  | 93.2% +/- 0.8  | -0.4% +/- 1.0  |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool          | 82.5% +/- 0.6  | 86.7% +/- 0.5  | -4.2% +/- 0.7  |

Head to head (seed 1001, 2,000 pairs): rl-a2c-pool wins 57.0% +/- 1.1 against odds2-pool-1 (rl-a2c-ft: 66.0%).

## Verdict

Verdict: drop

Refuted: 70% of manos against the pool made it worse, -4.2% +/- 0.7 behind odds2-pool-1 over the pool on a fresh seed (rl-a2c-ft: -3.8%), still -9.5% to -12.4% against sheriff, ahorrativo and prolijo, and only 57.0% head to head against odds2-pool-1 (from 66.0%). Within one mano the net can't tell which rival it faces, so more pool manos only average it over the mix; it needs memory of the rival across the partido (ideas.md).
