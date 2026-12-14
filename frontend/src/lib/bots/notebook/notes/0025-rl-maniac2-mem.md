# 0025 rl-maniac2-mem

2026-12-14

## Hypothesis

Same as note 0024 with the rival memory: maniac's habits (sings every mano, never folds) are what the memory measures, so this run gains more against maniac than 0024.

## Command

```
pnpm lab rl --iterations 25 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-partido-nomem --lr 0.002 --ema 0.98 --self 0.2 --league 0.2 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,maniac,maniac,maniac,scorekeeper,mirror --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror --gate rl-partido-nomem --seed 24 --workers 2 --slug rl-maniac2-mem --hypothesis 'Same as note 0024 with the rival memory: maniac'\''s habits (sings every mano, never folds) are what the memory measures, so this run gains more against maniac than 0024.'
```

## Results

Gate: rl-partido-nomem; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 104,475       | 0.322       | 0.21    | 79.4%             | +0.5% +/- 0.3    | yes (league 1)  |
| 2         | 219,808       | 0.222       | 0.22    | 79.4%             | +0.6% +/- 0.3    | yes (league 2)  |
| 3         | 334,842       | 0.242       | 0.22    | 79.5%             | +0.6% +/- 0.4    | yes (league 3)  |
| 4         | 448,521       | 0.245       | 0.23    | 79.6%             | +0.8% +/- 0.4    | yes (league 4)  |
| 5         | 567,677       | 0.235       | 0.23    | 79.7%             | +0.9% +/- 0.4    | yes (league 5)  |
| 6         | 682,531       | 0.254       | 0.23    | 80.0%             | +1.2% +/- 0.3    | yes (league 6)  |
| 7         | 801,724       | 0.240       | 0.24    | 80.2%             | +1.3% +/- 0.3    | yes (league 7)  |
| 8         | 926,815       | 0.266       | 0.23    | 80.2%             | +1.4% +/- 0.3    | yes (league 8)  |
| 9         | 1,045,563     | 0.256       | 0.24    | 80.4%             | +1.6% +/- 0.3    | yes (league 9)  |
| 10        | 1,165,727     | 0.264       | 0.24    | 80.3%             | +1.5% +/- 0.3    | no              |
| 11        | 1,284,968     | 0.266       | 0.24    | 80.5%             | +1.7% +/- 0.3    | yes (league 10) |
| 12        | 1,407,195     | 0.256       | 0.24    | 80.6%             | +1.8% +/- 0.3    | yes (league 11) |
| 13        | 1,535,514     | 0.254       | 0.25    | 80.6%             | +1.8% +/- 0.3    | yes (league 12) |
| 14        | 1,659,582     | 0.262       | 0.24    | 80.6%             | +1.8% +/- 0.3    | no              |
| 15        | 1,786,844     | 0.263       | 0.24    | 80.6%             | +1.7% +/- 0.3    | no              |
| 16        | 1,914,339     | 0.250       | 0.24    | 80.7%             | +1.9% +/- 0.3    | yes (league 13) |
| 17        | 2,038,196     | 0.258       | 0.26    | 81.1%             | +2.3% +/- 0.3    | yes (league 14) |
| 18        | 2,167,131     | 0.251       | 0.27    | 81.2%             | +2.4% +/- 0.3    | yes (league 15) |
| 19        | 2,298,830     | 0.271       | 0.28    | 81.0%             | +2.2% +/- 0.3    | no              |
| 20        | 2,427,041     | 0.257       | 0.28    | 80.8%             | +2.0% +/- 0.4    | no              |
| 21        | 2,553,202     | 0.259       | 0.29    | 80.8%             | +2.0% +/- 0.3    | no              |
| 22        | 2,687,248     | 0.251       | 0.27    | 80.6%             | +1.8% +/- 0.4    | no              |
| 23        | 2,817,088     | 0.271       | 0.29    | 80.6%             | +1.7% +/- 0.4    | no              |
| 24        | 2,945,243     | 0.265       | 0.30    | 80.8%             | +2.0% +/- 0.4    | no              |
| 25        | 3,079,126     | 0.258       | 0.29    | 80.5%             | +1.6% +/- 0.4    | no              |

### Fresh-seed check against the champion rl-partido-nomem (seed 1001, held-out cauteloso, ahorrativo and random added)

**rl-maniac2-mem vs rl-partido-nomem: +1.9% +/- 0.2 (better)**, partidos won, paired over the pool

4,000 duplicate partido pairs per opponent, seed 1001, target 30, 14.9 s. ms per decision: rl-maniac2-mem mean 0.0045, p50 0.0042, p95 0.0051; rl-partido-nomem mean 0.0039, p50 0.0037, p95 0.0045.

| Opponent      | rl-maniac2-mem | rl-partido-nomem | Difference     |
| ------------- | -------------- | ---------------- | -------------- |
| odds2-pool-1  | 62.4% +/- 0.8  | 61.5% +/- 0.8    | +0.9% +/- 0.8  |
| odds-tuned-1  | 68.5% +/- 0.8  | 65.0% +/- 0.8    | +3.5% +/- 0.7  |
| smart-tuned-1 | 69.2% +/- 0.8  | 73.8% +/- 0.8    | -4.7% +/- 0.7  |
| scorekeeper   | 74.5% +/- 0.8  | 69.2% +/- 0.8    | +5.3% +/- 0.7  |
| mirror        | 80.2% +/- 0.8  | 76.7% +/- 0.8    | +3.5% +/- 0.7  |
| mentiroso     | 83.0% +/- 0.7  | 84.3% +/- 0.7    | -1.3% +/- 0.6  |
| sheriff       | 85.1% +/- 0.7  | 84.7% +/- 0.7    | +0.4% +/- 0.5  |
| caller        | 86.7% +/- 0.7  | 85.8% +/- 0.7    | +1.0% +/- 0.4  |
| maniac        | 90.7% +/- 0.6  | 72.5% +/- 0.9    | +18.1% +/- 0.9 |
| envidioso     | 93.8% +/- 0.5  | 94.0% +/- 0.5    | -0.2% +/- 0.3  |
| ahorrativo    | 94.0% +/- 0.5  | 93.5% +/- 0.5    | +0.6% +/- 0.3  |
| prolijo       | 95.0% +/- 0.5  | 95.0% +/- 0.5    | 0.0% +/- 0.3   |
| random        | 96.0% +/- 0.4  | 96.0% +/- 0.4    | 0.0% +/- 0.4   |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0   | 0.0% +/- 0.0   |
| pool          | 84.2% +/- 0.3  | 82.3% +/- 0.3    | +1.9% +/- 0.2  |

From a random starting score: **rl-maniac2-mem vs rl-partido-nomem: +1.5% +/- 0.2 (better)**, partidos won from a random score, paired over the pool

Head to head (seed 1001, 2,000 pairs): rl-maniac2-mem wins 52.8% +/- 0.9 against rl-partido-nomem and 62.4% +/- 1.1 against odds2-pool-1.

## Verdict

Verdict: keep

Confirmed and promoted: with the rival memory and maniac weighted up, the RL bot beats the champion rl-partido-nomem by +1.9% +/- 0.2 over the pool (+1.5% from random scores) and 52.8% head to head; against maniac 72.5% to 90.7%, scorekeeper +5.3%, mirror +3.5%. Here the memory pays (0024 without it: +1.5%), unlike note 0021: maniac's habits are exactly what it measures. It gives back 4.7% against smart-tuned-1.
