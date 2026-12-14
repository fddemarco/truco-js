# 0014 odds2-pool2

2026-12-14

## Hypothesis

Rebuilding tables2 with odds2-pool-1 added to the bots that play the deals, then retuning, beats odds2-pool-1 (on its own tables) by at least 1% of partidos over the pool on a fresh seed: one more turn of the table/bot loop.

## Command

```
pnpm lab tune odds2 --pool caller,sheriff,mentiroso,envidioso,prolijo,odds-tuned-1,smart-tuned-1 --slug odds2-pool2 --validate 1 --hypothesis 'Rebuilding tables2 with odds2-pool-1 added to the bots that play the deals, then retuning, beats odds2-pool-1 (on its own tables) by at least 1% of partidos over the pool on a fresh seed: one more turn of the table/bot loop.'
```

## Results

Tuned on seed 1; replayed on seed 1001 against the untuned bot.

### odds2-pool2-1 (saved; tuning score 0.6833)

`{"envido_sing":0.163,"envido_accept":0.471,"envido_raise":0.808,"falta":0.944,"envido_bluff":0.426,"truco_sing":0.836,"truco_accept":0.199,"truco_raise":0.681,"bluff":0.012,"lead1":"low","lead2":"low"}`

**odds2-pool2-1 vs odds2: +2.8% +/- 0.4 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 1.2 s. ms per decision: odds2-pool2-1 mean 0.0011, p50 0.0010, p95 0.0019; odds2 mean 0.0011, p50 0.0010, p95 0.0018.

| Opponent      | odds2-pool2-1 | odds2         | Difference     |
| ------------- | ------------- | ------------- | -------------- |
| odds-tuned-1  | 71.2% +/- 1.1 | 62.5% +/- 1.2 | +8.6% +/- 1.2  |
| smart-tuned-1 | 73.6% +/- 1.1 | 62.9% +/- 1.2 | +10.7% +/- 1.2 |
| sheriff       | 84.8% +/- 1.0 | 83.0% +/- 1.1 | +1.8% +/- 0.8  |
| mentiroso     | 85.8% +/- 1.0 | 80.8% +/- 1.1 | +5.0% +/- 1.1  |
| caller        | 89.0% +/- 0.9 | 90.5% +/- 0.9 | -1.5% +/- 0.6  |
| envidioso     | 90.5% +/- 0.9 | 93.7% +/- 0.7 | -3.3% +/- 0.7  |
| prolijo       | 91.6% +/- 0.8 | 93.4% +/- 0.8 | -1.8% +/- 0.6  |
| pool          | 83.8% +/- 0.7 | 81.0% +/- 0.6 | +2.8% +/- 0.4  |

### odds2-pool2-1 vs odds-tuned-1 (seed 1001, same pool and seed as note 0011)

Both tables versions share one global, so odds2-pool2-1 and odds2-pool-1 cannot play in one process; each is compared to odds-tuned-1 on the same deals instead.

**odds2-pool2-1 vs odds-tuned-1: +1.5% +/- 0.4 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 1.7 s. ms per decision: odds2-pool2-1 mean 0.0015, p50 0.0009, p95 0.0019; odds-tuned-1 mean 0.0008, p50 0.0006, p95 0.0012.

| Opponent      | odds2-pool2-1  | odds-tuned-1   | Difference     |
| ------------- | -------------- | -------------- | -------------- |
| smart-tuned-1 | 73.6% +/- 1.1  | 53.1% +/- 0.8  | +20.5% +/- 1.3 |
| sheriff       | 84.8% +/- 1.0  | 80.3% +/- 1.1  | +4.5% +/- 1.0  |
| ahorrativo    | 85.6% +/- 1.0  | 94.5% +/- 0.7  | -8.9% +/- 1.0  |
| mentiroso     | 85.8% +/- 1.0  | 86.1% +/- 1.0  | -0.4% +/- 1.0  |
| caller        | 89.0% +/- 0.9  | 83.7% +/- 1.0  | +5.3% +/- 1.0  |
| envidioso     | 90.5% +/- 0.9  | 92.0% +/- 0.8  | -1.5% +/- 0.8  |
| random        | 91.1% +/- 0.9  | 92.5% +/- 0.8  | -1.4% +/- 1.2  |
| prolijo       | 91.6% +/- 0.8  | 96.4% +/- 0.6  | -4.8% +/- 0.7  |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool          | 88.0% +/- 0.5  | 86.5% +/- 0.4  | +1.5% +/- 0.4  |

Head to head (seed 1001, 2,000 pairs): odds2-pool2-1 wins 71.2% +/- 1.1 against odds-tuned-1 (odds2-pool-1: 65.4%).

## Verdict

Verdict: drop

Refuted over the pool: +1.5% +/- 0.4 over odds-tuned-1 against odds2-pool-1's +2.6% +/- 0.3 on the same deals. It plays the strong bots better (71.2% head to head against odds-tuned-1 vs 65.4%, smart-tuned-1 +20.5%) and the simple ones worse (ahorrativo -8.9%, caller +5.3% vs +6.9%): another turn of the loop shifts the tables toward strong singers. tables2.json restored to note 0011's.
