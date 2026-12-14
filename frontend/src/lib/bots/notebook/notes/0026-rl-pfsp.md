# 0026 rl-pfsp

2026-12-14

## Hypothesis

Prioritized opponents (pool bots drawn by (1 - my win rate)^2) win back smart-tuned-1 (69.2%, -4.7% in note 0025) by at least 3 points and keep maniac above 88%, beating the champion rl-maniac2-mem over the pool on a fresh seed.

## Command

```
pnpm lab rl --iterations 20 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 2 --init rl-maniac2-mem --lr 0.002 --ema 0.98 --self 0.2 --league 0.2 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror --gate rl-maniac2-mem --seed 26 --workers 2 --slug rl-pfsp --hypothesis 'Prioritized opponents (pool bots drawn by (1 - my win rate)^2) win back smart-tuned-1 (69.2%, -4.7% in note 0025) by at least 3 points and keep maniac above 88%, beating the champion rl-maniac2-mem over the pool on a fresh seed.'
```

## Results

Gate: rl-maniac2-mem; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 122,471       | 0.229       | 0.27    | 81.0%             | -0.2% +/- 0.2    | yes (league 1) |
| 2         | 251,766       | 0.157       | 0.28    | 80.9%             | -0.4% +/- 0.3    | no             |
| 3         | 379,064       | 0.182       | 0.29    | 80.5%             | -0.8% +/- 0.3    | no             |
| 4         | 505,593       | 0.169       | 0.29    | 80.1%             | -1.2% +/- 0.4    | no             |
| 5         | 628,755       | 0.184       | 0.31    | 79.8%             | -1.4% +/- 0.5    | no             |
| 6         | 749,248       | 0.190       | 0.31    | 80.0%             | -1.2% +/- 0.5    | no             |
| 7         | 872,985       | 0.212       | 0.31    | 80.6%             | -0.6% +/- 0.5    | no             |
| 8         | 999,378       | 0.208       | 0.31    | 81.2%             | -0.0% +/- 0.5    | yes (league 2) |
| 9         | 1,126,655     | 0.210       | 0.31    | 81.4%             | +0.1% +/- 0.4    | yes (league 3) |
| 10        | 1,250,840     | 0.207       | 0.31    | 81.2%             | +0.0% +/- 0.4    | no             |
| 11        | 1,377,936     | 0.229       | 0.33    | 82.0%             | +0.8% +/- 0.4    | yes (league 4) |
| 12        | 1,503,554     | 0.215       | 0.34    | 82.8%             | +1.5% +/- 0.3    | yes (league 5) |
| 13        | 1,625,788     | 0.196       | 0.34    | 82.7%             | +1.5% +/- 0.4    | no             |
| 14        | 1,751,989     | 0.213       | 0.33    | 82.8%             | +1.5% +/- 0.3    | yes (league 6) |
| 15        | 1,877,029     | 0.227       | 0.32    | 82.8%             | +1.5% +/- 0.3    | no             |
| 16        | 2,002,492     | 0.212       | 0.31    | 82.6%             | +1.4% +/- 0.3    | no             |
| 17        | 2,128,000     | 0.197       | 0.30    | 82.4%             | +1.1% +/- 0.4    | no             |
| 18        | 2,255,312     | 0.216       | 0.30    | 82.4%             | +1.2% +/- 0.4    | no             |
| 19        | 2,386,069     | 0.227       | 0.29    | 82.2%             | +1.0% +/- 0.4    | no             |
| 20        | 2,512,779     | 0.232       | 0.31    | 82.3%             | +1.1% +/- 0.4    | no             |

### Fresh-seed check against the champion rl-maniac2-mem (seed 1001)

**rl-pfsp vs rl-maniac2-mem: +0.8% +/- 0.2 (better)**, partidos won, paired over the pool

4,000 duplicate partido pairs per opponent, seed 1001, target 30, 14.7 s. ms per decision: rl-pfsp mean 0.0045, p50 0.0041, p95 0.0049; rl-maniac2-mem mean 0.0043, p50 0.0041, p95 0.0049.

| Opponent      | rl-pfsp        | rl-maniac2-mem | Difference    |
| ------------- | -------------- | -------------- | ------------- |
| odds2-pool-1  | 66.5% +/- 0.8  | 62.4% +/- 0.8  | +4.1% +/- 0.8 |
| odds-tuned-1  | 72.1% +/- 0.8  | 68.5% +/- 0.8  | +3.6% +/- 0.7 |
| smart-tuned-1 | 76.3% +/- 0.8  | 69.2% +/- 0.8  | +7.1% +/- 0.7 |
| scorekeeper   | 78.8% +/- 0.8  | 74.5% +/- 0.8  | +4.3% +/- 0.7 |
| mentiroso     | 80.7% +/- 0.8  | 83.0% +/- 0.7  | -2.3% +/- 0.6 |
| sheriff       | 84.2% +/- 0.7  | 85.1% +/- 0.7  | -0.9% +/- 0.6 |
| mirror        | 84.2% +/- 0.7  | 80.2% +/- 0.8  | +4.0% +/- 0.7 |
| caller        | 87.0% +/- 0.7  | 86.7% +/- 0.7  | +0.3% +/- 0.6 |
| ahorrativo    | 88.6% +/- 0.7  | 94.0% +/- 0.5  | -5.4% +/- 0.5 |
| maniac        | 90.5% +/- 0.6  | 90.7% +/- 0.6  | -0.2% +/- 0.5 |
| prolijo       | 92.7% +/- 0.6  | 95.0% +/- 0.5  | -2.3% +/- 0.4 |
| envidioso     | 93.8% +/- 0.5  | 93.8% +/- 0.5  | +0.1% +/- 0.4 |
| random        | 94.4% +/- 0.5  | 96.0% +/- 0.4  | -1.6% +/- 0.5 |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool          | 85.0% +/- 0.4  | 84.2% +/- 0.3  | +0.8% +/- 0.2 |

## Verdict

Verdict: keep

Confirmed: drawing pool bots by (1 - my win rate)^2 wins back smart-tuned-1 (69.2% to 76.3%, +7.1% +/- 0.7) and keeps maniac (90.5%), +0.8% +/- 0.2 over the champion on a fresh seed. Prioritized opponents fix the weak matchup that uniform sampling left. Not promoted alone: note 0031 builds on it.
