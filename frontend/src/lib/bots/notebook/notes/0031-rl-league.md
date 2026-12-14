# 0031 rl-league

2026-12-14

## Hypothesis

League training (main agent + exploiter, as in AlphaStar): adding the hunter of note 0029 to rl-pfsp's prioritized pool cuts the hunter's 67% against it below 55% and keeps the pool result within 0.3% of rl-pfsp.

## Command

```
pnpm lab rl --iterations 20 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 2 --init rl-pfsp --lr 0.002 --ema 0.98 --self 0.2 --league 0.2 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,hunter --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,hunter --gate rl-pfsp --seed 31 --workers 2 --slug rl-league --hypothesis 'League training (main agent + exploiter, as in AlphaStar): adding the hunter of note 0029 to rl-pfsp'\''s prioritized pool cuts the hunter'\''s 67% against it below 55% and keeps the pool result within 0.3% of rl-pfsp.'
```

## Results

Gate: rl-pfsp; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, hunter.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 121,456       | 0.215       | 0.34    | 79.4%             | -0.1% +/- 0.2    | yes (league 1) |
| 2         | 249,741       | 0.155       | 0.36    | 79.4%             | -0.1% +/- 0.2    | no             |
| 3         | 378,292       | 0.166       | 0.35    | 79.7%             | +0.2% +/- 0.2    | yes (league 2) |
| 4         | 504,564       | 0.180       | 0.35    | 79.7%             | +0.2% +/- 0.3    | yes (league 3) |
| 5         | 636,246       | 0.188       | 0.33    | 79.7%             | +0.2% +/- 0.3    | no             |
| 6         | 761,631       | 0.175       | 0.34    | 80.1%             | +0.6% +/- 0.3    | yes (league 4) |
| 7         | 884,786       | 0.183       | 0.35    | 80.0%             | +0.5% +/- 0.3    | no             |
| 8         | 1,011,958     | 0.187       | 0.33    | 80.0%             | +0.5% +/- 0.3    | no             |
| 9         | 1,142,002     | 0.203       | 0.32    | 80.1%             | +0.6% +/- 0.3    | yes (league 5) |
| 10        | 1,270,483     | 0.200       | 0.33    | 79.9%             | +0.4% +/- 0.3    | no             |
| 11        | 1,404,193     | 0.193       | 0.32    | 79.4%             | -0.1% +/- 0.4    | no             |
| 12        | 1,530,614     | 0.191       | 0.36    | 79.6%             | +0.1% +/- 0.4    | no             |
| 13        | 1,657,796     | 0.189       | 0.36    | 79.6%             | +0.1% +/- 0.4    | no             |
| 14        | 1,782,798     | 0.197       | 0.36    | 79.8%             | +0.3% +/- 0.4    | no             |
| 15        | 1,910,608     | 0.211       | 0.35    | 79.9%             | +0.4% +/- 0.4    | no             |
| 16        | 2,037,816     | 0.194       | 0.36    | 79.8%             | +0.3% +/- 0.4    | no             |
| 17        | 2,166,181     | 0.193       | 0.35    | 79.6%             | +0.1% +/- 0.4    | no             |
| 18        | 2,292,240     | 0.206       | 0.34    | 79.7%             | +0.2% +/- 0.4    | no             |
| 19        | 2,420,569     | 0.200       | 0.34    | 79.1%             | -0.4% +/- 0.4    | no             |
| 20        | 2,547,278     | 0.184       | 0.37    | 78.6%             | -0.9% +/- 0.4    | no             |

### Fresh-seed check against rl-pfsp (seed 1001)

**rl-league vs rl-pfsp: -0.7% +/- 0.2 (worse)**, partidos won, paired over the pool

4,000 duplicate partido pairs per opponent, seed 1001, target 30, 14.3 s. ms per decision: rl-league mean 0.0045, p50 0.0041, p95 0.0049; rl-pfsp mean 0.0043, p50 0.0041, p95 0.0050.

| Opponent      | rl-league      | rl-pfsp        | Difference    |
| ------------- | -------------- | -------------- | ------------- |
| odds2-pool-1  | 66.8% +/- 0.8  | 66.5% +/- 0.8  | +0.4% +/- 0.7 |
| odds-tuned-1  | 72.7% +/- 0.8  | 72.1% +/- 0.8  | +0.5% +/- 0.7 |
| scorekeeper   | 77.3% +/- 0.8  | 78.8% +/- 0.8  | -1.5% +/- 0.7 |
| mentiroso     | 79.5% +/- 0.8  | 80.7% +/- 0.8  | -1.2% +/- 0.6 |
| smart-tuned-1 | 81.3% +/- 0.8  | 76.3% +/- 0.8  | +5.0% +/- 0.7 |
| sheriff       | 82.7% +/- 0.8  | 84.2% +/- 0.7  | -1.5% +/- 0.5 |
| mirror        | 83.8% +/- 0.7  | 84.2% +/- 0.7  | -0.5% +/- 0.7 |
| caller        | 85.7% +/- 0.7  | 87.0% +/- 0.7  | -1.4% +/- 0.5 |
| ahorrativo    | 86.8% +/- 0.7  | 88.6% +/- 0.7  | -1.8% +/- 0.4 |
| maniac        | 87.1% +/- 0.7  | 90.5% +/- 0.6  | -3.3% +/- 0.6 |
| prolijo       | 91.1% +/- 0.6  | 92.7% +/- 0.6  | -1.6% +/- 0.4 |
| random        | 92.6% +/- 0.6  | 94.4% +/- 0.5  | -1.8% +/- 0.5 |
| envidioso     | 93.0% +/- 0.5  | 93.8% +/- 0.5  | -0.9% +/- 0.4 |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool          | 84.3% +/- 0.4  | 85.0% +/- 0.4  | -0.7% +/- 0.2 |

### The note 0029 hunter (trained against rl-maniac2-mem) against each version (seed 1001, 4,000 pairs; base column smart-tuned-1)

| Opponent       | hunter        | smart-tuned-1 | Difference     |
| -------------- | ------------- | ------------- | -------------- |
| rl-league      | 42.1% +/- 0.8 | 18.9% +/- 0.8 | +23.2% +/- 1.0 |
| es-pfsp        | 49.7% +/- 0.8 | 19.3% +/- 0.8 | +30.4% +/- 1.1 |
| rl-pfsp        | 56.6% +/- 0.7 | 23.8% +/- 0.8 | +32.8% +/- 1.1 |
| rl-maniac2-mem | 67.2% +/- 0.8 | 30.8% +/- 0.8 | +36.4% +/- 1.2 |

## Verdict

Verdict: drop

Half confirmed: with the hunter in its pool the main agent holds the hunter to 42.1% (from 56.6% for rl-pfsp and 67.2% for rl-maniac2-mem), but it gives back 0.7% +/- 0.2 over the pool. Against a fixed exploiter the league works; one exploiter is too narrow a target, and es-pfsp already holds the same hunter to 49.7% without training on it. A league needs fresh exploiters each round (note 0033 measures es-pfsp with its own).
