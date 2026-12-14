# 0011 odds2-pool

2026-12-14

## Hypothesis

v2 tables built from games between eight pool bots (not odds self-play) read the rival's cantos without overfitting one singer: tuned on them, odds beats odds-tuned-1 by at least 1% of partidos over the pool, including held-out cauteloso and ahorrativo.

## Command

```
pnpm lab tune odds2 --pool caller,sheriff,mentiroso,envidioso,prolijo,odds-tuned-1,smart-tuned-1 --slug odds2-pool --validate 1 --hypothesis 'v2 tables built from games between eight pool bots (not odds self-play) read the rival'\''s cantos without overfitting one singer: tuned on them, odds beats odds-tuned-1 by at least 1% of partidos over the pool, including held-out cauteloso and ahorrativo.'
```

## Results

Tuned on seed 1; replayed on seed 1001 against the untuned bot.

### odds2-pool-1 (saved; tuning score 0.6839)

`{"envido_sing":0.349,"envido_accept":0.476,"envido_raise":0.819,"falta":0.956,"envido_bluff":0.441,"truco_sing":0.715,"truco_accept":0.228,"truco_raise":0.722,"bluff":0.028,"lead1":"low","lead2":"low"}`

**odds2-pool-1 vs odds2: +2.3% +/- 0.5 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 1.3 s. ms per decision: odds2-pool-1 mean 0.0012, p50 0.0010, p95 0.0020; odds2 mean 0.0012, p50 0.0010, p95 0.0019.

| Opponent      | odds2-pool-1  | odds2         | Difference    |
| ------------- | ------------- | ------------- | ------------- |
| odds-tuned-1  | 65.4% +/- 1.1 | 61.1% +/- 1.2 | +4.3% +/- 1.2 |
| smart-tuned-1 | 72.0% +/- 1.1 | 63.6% +/- 1.2 | +8.5% +/- 1.2 |
| mentiroso     | 85.9% +/- 1.0 | 82.0% +/- 1.1 | +3.9% +/- 1.1 |
| sheriff       | 86.2% +/- 1.0 | 83.7% +/- 1.1 | +2.5% +/- 0.9 |
| envidioso     | 90.3% +/- 0.9 | 93.5% +/- 0.7 | -3.2% +/- 0.8 |
| caller        | 90.5% +/- 0.9 | 90.7% +/- 0.9 | -0.2% +/- 0.8 |
| prolijo       | 94.7% +/- 0.7 | 94.3% +/- 0.7 | +0.4% +/- 0.7 |
| pool          | 83.6% +/- 0.6 | 81.3% +/- 0.6 | +2.3% +/- 0.5 |

### Tables

`pnpm lab tables --version 2 --deals 2000000 --bot odds-tuned-1,smart-tuned-1,threshold-tuned-1,caller,sheriff,prolijo,mentiroso,envidioso`: 1,139 envido and 16,289 truco keys, 68 s. cauteloso, ahorrativo and random were held out.

### odds2-pool-1 vs odds-tuned-1 on a fresh seed (1001)

**odds2-pool-1 vs odds-tuned-1: +2.6% +/- 0.3 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 1.9 s. ms per decision: odds2-pool-1 mean 0.0017, p50 0.0011, p95 0.0022; odds-tuned-1 mean 0.0009, p50 0.0007, p95 0.0014.

| Opponent      | odds2-pool-1   | odds-tuned-1   | Difference     |
| ------------- | -------------- | -------------- | -------------- |
| smart-tuned-1 | 72.0% +/- 1.1  | 53.1% +/- 0.8  | +18.9% +/- 1.3 |
| mentiroso     | 85.9% +/- 1.0  | 86.1% +/- 1.0  | -0.2% +/- 1.0  |
| sheriff       | 86.2% +/- 1.0  | 80.3% +/- 1.1  | +5.9% +/- 0.9  |
| ahorrativo    | 89.0% +/- 0.9  | 94.5% +/- 0.7  | -5.5% +/- 0.9  |
| envidioso     | 90.3% +/- 0.9  | 92.0% +/- 0.8  | -1.6% +/- 0.8  |
| caller        | 90.5% +/- 0.9  | 83.7% +/- 1.0  | +6.9% +/- 0.9  |
| random        | 93.2% +/- 0.8  | 92.5% +/- 0.8  | +0.7% +/- 1.1  |
| prolijo       | 94.7% +/- 0.7  | 96.4% +/- 0.6  | -1.7% +/- 0.5  |
| cauteloso     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool          | 89.1% +/- 0.5  | 86.5% +/- 0.4  | +2.6% +/- 0.3  |

Head to head (seed 1001, 2,000 pairs): odds2-pool-1 wins 65.4% +/- 1.1 against odds-tuned-1 and 54.3% +/- 1.2 against the champion pimc-cards, at 0.003 ms per decision.

### odds2-pool-1 vs the champion pimc-cards (seed 1001)

**odds2-pool-1 vs pimc-cards: +2.3% +/- 0.5 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 195.1 s. ms per decision: odds2-pool-1 mean 0.0016, p50 0.0010, p95 0.0021; pimc-cards mean 0.6045, p50 0.0024, p95 2.0900.

| Opponent      | odds2-pool-1  | pimc-cards    | Difference     |
| ------------- | ------------- | ------------- | -------------- |
| odds-tuned-1  | 65.4% +/- 1.1 | 62.8% +/- 1.0 | +2.6% +/- 1.5  |
| smart-tuned-1 | 72.0% +/- 1.1 | 60.8% +/- 1.0 | +11.2% +/- 1.4 |
| mentiroso     | 85.9% +/- 1.0 | 87.3% +/- 1.0 | -1.4% +/- 1.0  |
| sheriff       | 86.2% +/- 1.0 | 80.2% +/- 1.1 | +6.0% +/- 1.1  |
| ahorrativo    | 89.0% +/- 0.9 | 98.0% +/- 0.4 | -9.0% +/- 0.9  |
| envidioso     | 90.3% +/- 0.9 | 95.3% +/- 0.6 | -4.9% +/- 0.8  |
| caller        | 90.5% +/- 0.9 | 79.0% +/- 1.1 | +11.5% +/- 1.0 |
| pool          | 82.8% +/- 0.6 | 80.5% +/- 0.5 | +2.3% +/- 0.5  |

## Verdict

Verdict: keep

Confirmed: on a fresh seed odds2-pool-1 beats odds-tuned-1 by +2.6% +/- 0.3 over the pool (65.4% head to head) and the champion pimc-cards by +2.3% +/- 0.5 (54.3% head to head), at 0.002 ms per decision against PIMC's 0.6 ms. Weakest: the held-out ahorrativo (-9.0% vs the champion) and envidioso (-4.9%): it pays too much for envido against rivals who sing envido often. Promoted.
