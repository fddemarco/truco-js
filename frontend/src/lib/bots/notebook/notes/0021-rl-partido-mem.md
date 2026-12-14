# 0021 rl-partido-mem

2026-12-14

## Hypothesis

Trained on whole partidos (half from random starting scores, reward = partido won) with a memory of what this rival did in earlier manos, warm-started from rl-a2c-ft, the RL bot closes its gap to odds2-pool-1 over the pool to within 1% (from -3.8%), mostly against the simple bots it lost to (prolijo, ahorrativo, sheriff).

## Command

```
pnpm lab rl --iterations 20 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-a2c-ft --lr 0.001 --ema 0.98 --seed 21 --workers 2 --slug rl-partido-mem --hypothesis 'Trained on whole partidos (half from random starting scores, reward = partido won) with a memory of what this rival did in earlier manos, warm-started from rl-a2c-ft, the RL bot closes its gap to odds2-pool-1 over the pool to within 1% (from -3.8%), mostly against the simple bots it lost to (prolijo, ahorrativo, sheriff).'
```

## Results

Gate: odds2-pool-1; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, caller, sheriff, mentiroso, envidioso, prolijo.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 1         | 116,296       | 0.277       | 0.21    | 78.8%             | -0.4% +/- 0.7    | yes (league 1) |
| 2         | 253,134       | 0.171       | 0.23    | 79.9%             | +0.7% +/- 0.6    | yes (league 2) |
| 3         | 392,770       | 0.170       | 0.23    | 80.6%             | +1.4% +/- 0.6    | yes (league 3) |
| 4         | 538,489       | 0.151       | 0.23    | 80.6%             | +1.4% +/- 0.5    | no             |
| 5         | 682,246       | 0.177       | 0.22    | 80.5%             | +1.2% +/- 0.5    | no             |
| 6         | 825,096       | 0.157       | 0.23    | 80.3%             | +1.1% +/- 0.5    | no             |
| 7         | 967,886       | 0.172       | 0.23    | 80.4%             | +1.1% +/- 0.5    | no             |
| 8         | 1,108,799     | 0.183       | 0.24    | 80.4%             | +1.2% +/- 0.5    | no             |
| 9         | 1,255,220     | 0.173       | 0.24    | 80.2%             | +0.9% +/- 0.5    | no             |
| 10        | 1,397,691     | 0.158       | 0.24    | 80.3%             | +1.0% +/- 0.5    | no             |
| 11        | 1,535,731     | 0.164       | 0.24    | 80.2%             | +1.0% +/- 0.5    | no             |
| 12        | 1,679,489     | 0.160       | 0.24    | 79.8%             | +0.6% +/- 0.5    | no             |
| 13        | 1,827,210     | 0.161       | 0.24    | 79.5%             | +0.3% +/- 0.5    | no             |
| 14        | 1,970,359     | 0.155       | 0.25    | 80.1%             | +0.9% +/- 0.5    | no             |
| 15        | 2,109,674     | 0.164       | 0.25    | 80.4%             | +1.2% +/- 0.5    | no             |
| 16        | 2,258,299     | 0.156       | 0.25    | 80.3%             | +1.1% +/- 0.5    | no             |
| 17        | 2,404,976     | 0.150       | 0.25    | 80.4%             | +1.1% +/- 0.5    | no             |
| 18        | 2,555,227     | 0.182       | 0.25    | 80.2%             | +1.0% +/- 0.5    | no             |
| 19        | 2,703,124     | 0.185       | 0.26    | 80.2%             | +1.0% +/- 0.5    | no             |
| 20        | 2,844,406     | 0.162       | 0.26    | 80.3%             | +1.1% +/- 0.5    | no             |

### Fresh-seed check against odds2-pool-1 (seed 1001, held-out cauteloso, ahorrativo and random added)

From 0-0:

**rl-partido-mem vs odds2-pool-1: -0.2% +/- 0.3 (no difference larger than 0.01)**, partidos won, paired over the pool

4,000 duplicate partido pairs per opponent, seed 1001, target 30, 6.9 s. ms per decision: rl-partido-mem mean 0.0046, p50 0.0042, p95 0.0050; odds2-pool-1 mean 0.0011, p50 0.0009, p95 0.0017.

| Opponent      | rl-partido-mem | odds2-pool-1   | Difference    |
| ------------- | -------------- | -------------- | ------------- |
| odds-tuned-1  | 67.1% +/- 0.8  | 65.9% +/- 0.8  | +1.2% +/- 0.9 |
| smart-tuned-1 | 72.1% +/- 0.8  | 71.8% +/- 0.8  | +0.4% +/- 0.9 |
| mentiroso     | 83.7% +/- 0.7  | 86.3% +/- 0.7  | -2.6% +/- 0.8 |
| sheriff       | 84.0% +/- 0.7  | 86.4% +/- 0.7  | -2.3% +/- 0.8 |
| caller        | 85.9% +/- 0.7  | 90.7% +/- 0.6  | -4.8% +/- 0.7 |
| ahorrativo    | 90.6% +/- 0.6  | 88.5% +/- 0.7  | +2.0% +/- 0.7 |
| prolijo       | 92.8% +/- 0.5  | 94.7% +/- 0.5  | -1.9% +/- 0.6 |
| envidioso     | 93.2% +/- 0.5  | 89.8% +/- 0.6  | +3.3% +/- 0.7 |
| random        | 95.1% +/- 0.5  | 92.4% +/- 0.6  | +2.7% +/- 0.7 |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool          | 86.4% +/- 0.4  | 86.6% +/- 0.3  | -0.2% +/- 0.3 |

From a random starting score (`--metric start`):

**rl-partido-mem vs odds2-pool-1: +1.4% +/- 0.3 (better)**, partidos won from a random score, paired over the pool

4,000 duplicate start pairs per opponent, seed 1001, target 30, 3.7 s. ms per decision: rl-partido-mem mean 0.0048, p50 0.0042, p95 0.0052; odds2-pool-1 mean 0.0012, p50 0.0010, p95 0.0019.

| Opponent      | rl-partido-mem | odds2-pool-1  | Difference    |
| ------------- | -------------- | ------------- | ------------- |
| odds-tuned-1  | 53.8% +/- 1.3  | 53.6% +/- 1.3 | +0.3% +/- 0.7 |
| smart-tuned-1 | 56.6% +/- 1.3  | 55.8% +/- 1.3 | +0.8% +/- 0.7 |
| sheriff       | 61.3% +/- 1.3  | 62.5% +/- 1.3 | -1.3% +/- 0.6 |
| caller        | 61.7% +/- 1.3  | 65.2% +/- 1.3 | -3.5% +/- 0.6 |
| mentiroso     | 63.3% +/- 1.3  | 63.5% +/- 1.3 | -0.2% +/- 0.7 |
| envidioso     | 70.3% +/- 1.2  | 65.3% +/- 1.3 | +5.0% +/- 0.7 |
| ahorrativo    | 70.8% +/- 1.2  | 66.4% +/- 1.3 | +4.4% +/- 0.7 |
| prolijo       | 72.2% +/- 1.2  | 69.7% +/- 1.2 | +2.5% +/- 0.6 |
| random        | 74.0% +/- 1.2  | 74.2% +/- 1.1 | -0.2% +/- 0.8 |
| cauteloso     | 93.4% +/- 0.7  | 86.6% +/- 0.9 | +6.8% +/- 0.6 |
| pool          | 67.7% +/- 1.0  | 66.3% +/- 1.1 | +1.4% +/- 0.3 |

Head to head (seed 1001, 2,000 pairs): rl-partido-mem wins 63.7% +/- 1.1 against odds2-pool-1.

## Verdict

Verdict: drop

Whole partidos fixed the RL bot, but the memory did not add to it: on a fresh seed -0.2% +/- 0.3 against odds2-pool-1 from 0-0 and +1.4% +/- 0.3 from random scores, while the same run without memory (note 0022) does +0.6% and +1.3%. Over one partido the memory's rates stay close to their prior, and the pool bots don't change style between manos, so the cantos of the current mano already say most of it. Keep the code for opponents that do adapt.
