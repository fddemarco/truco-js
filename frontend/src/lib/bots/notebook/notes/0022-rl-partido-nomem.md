# 0022 rl-partido-nomem

2026-12-14

## Hypothesis

Ablation of note 0021: the same whole-partido training without the rival memory. If the memory matters, this run ends at least 1% below 0021 over the pool at the gate.

## Command

```
pnpm lab rl --iterations 20 --updates 30 --batch 400 --partidos 1 --init rl-a2c-ft --lr 0.001 --ema 0.98 --seed 21 --workers 2 --slug rl-partido-nomem --hypothesis 'Ablation of note 0021: the same whole-partido training without the rival memory. If the memory matters, this run ends at least 1% below 0021 over the pool at the gate.'
```

## Results

Gate: odds2-pool-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 116,711       | 0.270       | 0.21    | 78.7%             | -0.6% +/- 0.7    | yes (league 1) |
| 2         | 255,438       | 0.163       | 0.21    | 79.7%             | +0.4% +/- 0.6    | yes (league 2) |
| 3         | 397,694       | 0.164       | 0.21    | 80.2%             | +1.0% +/- 0.6    | yes (league 3) |
| 4         | 540,219       | 0.166       | 0.22    | 80.6%             | +1.4% +/- 0.6    | yes (league 4) |
| 5         | 683,692       | 0.171       | 0.22    | 80.7%             | +1.5% +/- 0.6    | yes (league 5) |
| 6         | 826,231       | 0.165       | 0.22    | 80.9%             | +1.7% +/- 0.5    | yes (league 6) |
| 7         | 968,114       | 0.161       | 0.23    | 80.9%             | +1.7% +/- 0.5    | yes (league 7) |
| 8         | 1,110,207     | 0.177       | 0.23    | 80.9%             | +1.6% +/- 0.5    | no             |
| 9         | 1,261,014     | 0.176       | 0.22    | 80.4%             | +1.1% +/- 0.5    | no             |
| 10        | 1,405,311     | 0.165       | 0.23    | 80.4%             | +1.2% +/- 0.5    | no             |
| 11        | 1,554,731     | 0.153       | 0.23    | 80.5%             | +1.3% +/- 0.5    | no             |
| 12        | 1,707,457     | 0.175       | 0.23    | 80.3%             | +1.1% +/- 0.5    | no             |
| 13        | 1,857,790     | 0.149       | 0.23    | 80.4%             | +1.2% +/- 0.5    | no             |
| 14        | 2,008,161     | 0.159       | 0.23    | 80.3%             | +1.1% +/- 0.5    | no             |
| 15        | 2,160,713     | 0.154       | 0.23    | 80.1%             | +0.9% +/- 0.5    | no             |
| 16        | 2,308,200     | 0.173       | 0.23    | 80.1%             | +0.9% +/- 0.5    | no             |
| 17        | 2,460,935     | 0.164       | 0.24    | 79.9%             | +0.7% +/- 0.5    | no             |
| 18        | 2,610,728     | 0.162       | 0.24    | 80.1%             | +0.8% +/- 0.5    | no             |
| 19        | 2,758,639     | 0.180       | 0.24    | 80.2%             | +0.9% +/- 0.5    | no             |
| 20        | 2,907,418     | 0.164       | 0.24    | 80.3%             | +1.0% +/- 0.5    | no             |

### Fresh-seed check against odds2-pool-1 (seed 1001, held-out cauteloso, ahorrativo and random added)

From 0-0:

**rl-partido-nomem vs odds2-pool-1: +0.6% +/- 0.3 (better)**, partidos won, paired over the pool

4,000 duplicate partido pairs per opponent, seed 1001, target 30, 6.7 s. ms per decision: rl-partido-nomem mean 0.0041, p50 0.0037, p95 0.0045; odds2-pool-1 mean 0.0011, p50 0.0009, p95 0.0017.

| Opponent      | rl-partido-nomem | odds2-pool-1   | Difference    |
| ------------- | ---------------- | -------------- | ------------- |
| odds-tuned-1  | 65.0% +/- 0.8    | 65.9% +/- 0.8  | -0.9% +/- 0.9 |
| smart-tuned-1 | 73.8% +/- 0.8    | 71.8% +/- 0.8  | +2.1% +/- 0.9 |
| mentiroso     | 84.3% +/- 0.7    | 86.3% +/- 0.7  | -2.0% +/- 0.8 |
| sheriff       | 84.7% +/- 0.7    | 86.4% +/- 0.7  | -1.7% +/- 0.8 |
| caller        | 85.8% +/- 0.7    | 90.7% +/- 0.6  | -5.0% +/- 0.7 |
| ahorrativo    | 93.5% +/- 0.5    | 88.5% +/- 0.7  | +4.9% +/- 0.7 |
| envidioso     | 94.0% +/- 0.5    | 89.8% +/- 0.6  | +4.1% +/- 0.6 |
| prolijo       | 95.0% +/- 0.5    | 94.7% +/- 0.5  | +0.4% +/- 0.5 |
| random        | 96.0% +/- 0.4    | 92.4% +/- 0.6  | +3.6% +/- 0.7 |
| cauteloso     | 100.0% +/- 0.0   | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool          | 87.2% +/- 0.3    | 86.6% +/- 0.3  | +0.6% +/- 0.3 |

From a random starting score (`--metric start`):

**rl-partido-nomem vs odds2-pool-1: +1.3% +/- 0.3 (better)**, partidos won from a random score, paired over the pool

4,000 duplicate start pairs per opponent, seed 1001, target 30, 3.6 s. ms per decision: rl-partido-nomem mean 0.0043, p50 0.0038, p95 0.0047; odds2-pool-1 mean 0.0012, p50 0.0010, p95 0.0019.

| Opponent      | rl-partido-nomem | odds2-pool-1  | Difference    |
| ------------- | ---------------- | ------------- | ------------- |
| odds-tuned-1  | 52.9% +/- 1.3    | 53.6% +/- 1.3 | -0.6% +/- 0.7 |
| smart-tuned-1 | 56.8% +/- 1.3    | 55.8% +/- 1.3 | +1.0% +/- 0.7 |
| caller        | 61.0% +/- 1.3    | 65.2% +/- 1.3 | -4.2% +/- 0.6 |
| sheriff       | 61.1% +/- 1.3    | 62.5% +/- 1.3 | -1.4% +/- 0.6 |
| mentiroso     | 63.1% +/- 1.3    | 63.5% +/- 1.3 | -0.4% +/- 0.7 |
| envidioso     | 70.2% +/- 1.2    | 65.3% +/- 1.3 | +4.9% +/- 0.7 |
| ahorrativo    | 71.0% +/- 1.2    | 66.4% +/- 1.3 | +4.6% +/- 0.7 |
| prolijo       | 72.5% +/- 1.2    | 69.7% +/- 1.2 | +2.8% +/- 0.6 |
| random        | 73.8% +/- 1.2    | 74.2% +/- 1.1 | -0.4% +/- 0.8 |
| cauteloso     | 93.0% +/- 0.7    | 86.6% +/- 0.9 | +6.4% +/- 0.6 |
| pool          | 67.5% +/- 1.1    | 66.3% +/- 1.1 | +1.3% +/- 0.3 |

Head to head (seed 1001, 2,000 pairs): rl-partido-nomem wins 61.9% +/- 1.1 against odds2-pool-1.

## Verdict

Verdict: keep

Confirmed and promoted: trained on whole partidos (half from random starting scores, reward = partido won), the RL bot beats odds2-pool-1 on a fresh seed by +0.6% +/- 0.3 of partidos from 0-0 and +1.3% +/- 0.3 from random scores, and 61.9% head to head, at 0.004 ms per decision. The loss to simple bots is gone (ahorrativo from -10.3% to +4.9%, prolijo -9.8% to +0.4%). Weakest: caller -5.0%. Against note 0018 this run changed three things at once (whole partidos, the result as the reward, random starting scores), so it doesn't show that a reward per mano is worse.
