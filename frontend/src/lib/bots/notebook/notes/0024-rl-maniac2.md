# 0024 rl-maniac2

2026-12-14

## Hypothesis

With maniac as 4 of 14 pool slots and 60% of partidos against the pool (about 17% against maniac), gated against the champion itself, the RL bot gains at least 5 points against maniac on a fresh seed without losing over the rest of the pool.

## Command

```
pnpm lab rl --iterations 25 --updates 30 --batch 400 --partidos 1 --init rl-partido-nomem --lr 0.002 --ema 0.98 --self 0.2 --league 0.2 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,maniac,maniac,maniac,scorekeeper,mirror --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror --gate rl-partido-nomem --seed 24 --workers 2 --slug rl-maniac2 --hypothesis 'With maniac as 4 of 14 pool slots and 60% of partidos against the pool (about 17% against maniac), gated against the champion itself, the RL bot gains at least 5 points against maniac on a fresh seed without losing over the rest of the pool.'
```

## Results

Gate: rl-partido-nomem; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 102,981       | 0.313       | 0.22    | 79.4%             | +0.5% +/- 0.3    | yes (league 1)  |
| 2         | 213,302       | 0.243       | 0.23    | 79.4%             | +0.5% +/- 0.4    | yes (league 2)  |
| 3         | 338,516       | 0.252       | 0.22    | 79.7%             | +0.9% +/- 0.3    | yes (league 3)  |
| 4         | 466,251       | 0.252       | 0.21    | 79.6%             | +0.8% +/- 0.3    | no              |
| 5         | 594,026       | 0.253       | 0.22    | 79.7%             | +0.9% +/- 0.3    | yes (league 4)  |
| 6         | 719,986       | 0.245       | 0.23    | 79.9%             | +1.1% +/- 0.3    | yes (league 5)  |
| 7         | 845,281       | 0.256       | 0.23    | 80.1%             | +1.3% +/- 0.3    | yes (league 6)  |
| 8         | 970,701       | 0.277       | 0.22    | 80.5%             | +1.7% +/- 0.3    | yes (league 7)  |
| 9         | 1,098,376     | 0.264       | 0.22    | 80.7%             | +1.8% +/- 0.4    | yes (league 8)  |
| 10        | 1,227,139     | 0.256       | 0.23    | 80.7%             | +1.9% +/- 0.4    | yes (league 9)  |
| 11        | 1,358,024     | 0.254       | 0.23    | 80.8%             | +2.0% +/- 0.4    | yes (league 10) |
| 12        | 1,476,684     | 0.248       | 0.24    | 80.6%             | +1.7% +/- 0.4    | no              |
| 13        | 1,602,891     | 0.247       | 0.24    | 80.6%             | +1.8% +/- 0.4    | no              |
| 14        | 1,731,802     | 0.273       | 0.24    | 80.6%             | +1.7% +/- 0.4    | no              |
| 15        | 1,870,160     | 0.252       | 0.24    | 80.7%             | +1.9% +/- 0.4    | no              |
| 16        | 2,006,266     | 0.275       | 0.24    | 80.7%             | +1.8% +/- 0.4    | no              |
| 17        | 2,137,264     | 0.243       | 0.24    | 80.7%             | +1.9% +/- 0.3    | no              |
| 18        | 2,269,796     | 0.263       | 0.25    | 80.4%             | +1.6% +/- 0.4    | no              |
| 19        | 2,403,585     | 0.264       | 0.25    | 80.4%             | +1.6% +/- 0.3    | no              |
| 20        | 2,530,787     | 0.246       | 0.26    | 80.5%             | +1.6% +/- 0.3    | no              |
| 21        | 2,655,805     | 0.250       | 0.27    | 80.7%             | +1.8% +/- 0.3    | no              |
| 22        | 2,777,175     | 0.266       | 0.28    | 80.6%             | +1.7% +/- 0.4    | no              |
| 23        | 2,901,100     | 0.265       | 0.28    | 80.6%             | +1.8% +/- 0.4    | no              |
| 24        | 3,028,501     | 0.266       | 0.27    | 80.6%             | +1.8% +/- 0.4    | no              |
| 25        | 3,144,962     | 0.257       | 0.27    | 80.4%             | +1.6% +/- 0.4    | no              |

### Fresh-seed check against the champion rl-partido-nomem (seed 1001, held-out cauteloso, ahorrativo and random added)

**rl-maniac2 vs rl-partido-nomem: +1.5% +/- 0.2 (better)**, partidos won, paired over the pool

4,000 duplicate partido pairs per opponent, seed 1001, target 30, 13.8 s. ms per decision: rl-maniac2 mean 0.0040, p50 0.0037, p95 0.0045; rl-partido-nomem mean 0.0039, p50 0.0037, p95 0.0045.

| Opponent      | rl-maniac2     | rl-partido-nomem | Difference     |
| ------------- | -------------- | ---------------- | -------------- |
| odds2-pool-1  | 60.2% +/- 0.8  | 61.5% +/- 0.8    | -1.4% +/- 0.8  |
| odds-tuned-1  | 68.9% +/- 0.8  | 65.0% +/- 0.8    | +3.9% +/- 0.7  |
| smart-tuned-1 | 71.7% +/- 0.8  | 73.8% +/- 0.8    | -2.1% +/- 0.7  |
| scorekeeper   | 71.9% +/- 0.8  | 69.2% +/- 0.8    | +2.7% +/- 0.7  |
| mirror        | 80.5% +/- 0.8  | 76.7% +/- 0.8    | +3.8% +/- 0.7  |
| mentiroso     | 81.9% +/- 0.8  | 84.3% +/- 0.7    | -2.4% +/- 0.6  |
| sheriff       | 85.1% +/- 0.7  | 84.7% +/- 0.7    | +0.4% +/- 0.6  |
| caller        | 87.9% +/- 0.7  | 85.8% +/- 0.7    | +2.1% +/- 0.5  |
| maniac        | 90.5% +/- 0.6  | 72.5% +/- 0.9    | +17.9% +/- 0.9 |
| ahorrativo    | 91.2% +/- 0.6  | 93.5% +/- 0.5    | -2.2% +/- 0.4  |
| prolijo       | 93.8% +/- 0.5  | 95.0% +/- 0.5    | -1.3% +/- 0.3  |
| envidioso     | 94.4% +/- 0.5  | 94.0% +/- 0.5    | +0.4% +/- 0.3  |
| random        | 95.4% +/- 0.5  | 96.0% +/- 0.4    | -0.6% +/- 0.5  |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0   | 0.0% +/- 0.0   |
| pool          | 83.8% +/- 0.4  | 82.3% +/- 0.3    | +1.5% +/- 0.2  |

From a random starting score: **rl-maniac2 vs rl-partido-nomem: +1.3% +/- 0.2 (better)**, partidos won from a random score, paired over the pool

## Verdict

Verdict: drop

Confirmed but superseded by note 0025: maniac weighted to about 17% of training partidos lifts it from 72.5% to 90.5% against maniac (+17.9% +/- 0.9) and +1.5% +/- 0.2 over the pool (+1.3% from random scores). The same run with the rival memory does better on every count, so 0025 is promoted instead.
