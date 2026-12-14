# 0010 odds2-tuned

2026-12-14

## Hypothesis

Bars tuned on the v2 tables (rival's cantos) beat odds-tuned-1 by at least 1% of partidos over the pool; tuning replays against untuned odds2, then a paired eval against odds-tuned-1 decides.

## Command

```
pnpm lab tune odds2 --pool caller,sheriff,mentiroso,envidioso,prolijo,odds-tuned-1,smart-tuned-1 --slug odds2-tuned --hypothesis 'Bars tuned on the v2 tables (rival'\''s cantos) beat odds-tuned-1 by at least 1% of partidos over the pool; tuning replays against untuned odds2, then a paired eval against odds-tuned-1 decides.'
```

## Results

Tuned on seed 1; replayed on seed 1001 against the untuned bot.

### odds2-tuned-1 (saved; tuning score 0.4821)

`{"envido_sing":0.276,"envido_accept":0.669,"envido_raise":0.949,"falta":0.926,"envido_bluff":0.44,"truco_sing":0.651,"truco_accept":0.238,"truco_raise":0.617,"bluff":0.119,"lead1":"low","lead2":"low"}`

**odds2-tuned-1 vs odds2: +3.0% +/- 0.5 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 0.9 s. ms per decision: odds2-tuned-1 mean 0.0010, p50 0.0009, p95 0.0017; odds2 mean 0.0011, p50 0.0009, p95 0.0017.

| Opponent      | odds2-tuned-1 | odds2         | Difference     |
| ------------- | ------------- | ------------- | -------------- |
| sheriff       | 64.5% +/- 1.4 | 61.1% +/- 1.4 | +3.4% +/- 0.8  |
| caller        | 65.7% +/- 1.4 | 64.7% +/- 1.5 | +1.0% +/- 0.7  |
| smart-tuned-1 | 66.8% +/- 1.1 | 65.8% +/- 1.2 | +1.0% +/- 1.2  |
| odds-tuned-1  | 69.8% +/- 1.1 | 64.5% +/- 1.2 | +5.3% +/- 1.2  |
| prolijo       | 74.0% +/- 1.3 | 73.3% +/- 1.3 | +0.7% +/- 0.7  |
| mentiroso     | 84.3% +/- 1.0 | 73.1% +/- 1.2 | +11.2% +/- 1.2 |
| envidioso     | 91.2% +/- 0.8 | 92.8% +/- 0.8 | -1.6% +/- 0.7  |
| pool          | 73.8% +/- 0.7 | 70.8% +/- 0.7 | +3.0% +/- 0.5  |

### odds2-tuned-2 (saved; tuning score 0.4671)

`{"envido_sing":0.31,"envido_accept":0.658,"envido_raise":0.875,"falta":0.926,"envido_bluff":0.415,"truco_sing":0.935,"truco_accept":0.149,"truco_raise":0.728,"bluff":0.089,"lead1":"low","lead2":"low"}`

**odds2-tuned-2 vs odds2: +2.8% +/- 0.5 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 1.0 s. ms per decision: odds2-tuned-2 mean 0.0010, p50 0.0009, p95 0.0018; odds2 mean 0.0011, p50 0.0009, p95 0.0017.

| Opponent      | odds2-tuned-2 | odds2         | Difference     |
| ------------- | ------------- | ------------- | -------------- |
| sheriff       | 62.6% +/- 1.4 | 61.1% +/- 1.4 | +1.5% +/- 0.9  |
| caller        | 64.9% +/- 1.4 | 64.7% +/- 1.5 | +0.2% +/- 0.8  |
| smart-tuned-1 | 68.5% +/- 1.1 | 65.8% +/- 1.2 | +2.7% +/- 1.2  |
| odds-tuned-1  | 70.5% +/- 1.1 | 64.5% +/- 1.2 | +6.0% +/- 1.2  |
| prolijo       | 71.4% +/- 1.3 | 73.3% +/- 1.3 | -1.9% +/- 0.8  |
| mentiroso     | 86.8% +/- 1.0 | 73.1% +/- 1.2 | +13.8% +/- 1.3 |
| envidioso     | 90.0% +/- 0.9 | 92.8% +/- 0.8 | -2.8% +/- 0.8  |
| pool          | 73.5% +/- 0.7 | 70.8% +/- 0.7 | +2.8% +/- 0.5  |

### odds2-tuned-3 (saved; tuning score 0.4667)

`{"envido_sing":0.291,"envido_accept":0.57,"envido_raise":0.839,"falta":0.93,"envido_bluff":0.46,"truco_sing":0.921,"truco_accept":0.166,"truco_raise":0.609,"bluff":0.212,"lead1":"low","lead2":"low"}`

**odds2-tuned-3 vs odds2: +2.8% +/- 0.5 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 1.0 s. ms per decision: odds2-tuned-3 mean 0.0012, p50 0.0010, p95 0.0020; odds2 mean 0.0011, p50 0.0010, p95 0.0019.

| Opponent      | odds2-tuned-3 | odds2         | Difference     |
| ------------- | ------------- | ------------- | -------------- |
| sheriff       | 62.3% +/- 1.4 | 61.1% +/- 1.4 | +1.2% +/- 0.9  |
| caller        | 64.4% +/- 1.4 | 64.7% +/- 1.5 | -0.3% +/- 0.7  |
| smart-tuned-1 | 68.8% +/- 1.1 | 65.8% +/- 1.2 | +3.0% +/- 1.2  |
| odds-tuned-1  | 70.9% +/- 1.1 | 64.5% +/- 1.2 | +6.3% +/- 1.2  |
| prolijo       | 72.5% +/- 1.3 | 73.3% +/- 1.3 | -0.8% +/- 0.8  |
| mentiroso     | 85.0% +/- 1.0 | 73.1% +/- 1.2 | +11.9% +/- 1.3 |
| envidioso     | 91.1% +/- 0.8 | 92.8% +/- 0.8 | -1.7% +/- 0.7  |
| pool          | 73.6% +/- 0.7 | 70.8% +/- 0.7 | +2.8% +/- 0.5  |

### odds2-tuned-1 vs odds-tuned-1 (seed 1)

**odds2-tuned-1 vs odds-tuned-1: -7.1% +/- 0.8 (worse)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1, target 30, 1.2 s. ms per decision: odds2-tuned-1 mean 0.0019, p50 0.0010, p95 0.0024; odds-tuned-1 mean 0.0008, p50 0.0006, p95 0.0013.

| Opponent      | odds2-tuned-1 | odds-tuned-1  | Difference     |
| ------------- | ------------- | ------------- | -------------- |
| caller        | 65.5% +/- 1.4 | 83.1% +/- 1.1 | -17.6% +/- 1.5 |
| sheriff       | 65.7% +/- 1.4 | 80.4% +/- 1.1 | -14.7% +/- 1.5 |
| smart-tuned-1 | 67.6% +/- 1.2 | 53.6% +/- 0.8 | +13.9% +/- 1.3 |
| prolijo       | 75.0% +/- 1.3 | 97.1% +/- 0.5 | -22.1% +/- 1.3 |
| mentiroso     | 85.3% +/- 1.0 | 86.3% +/- 1.0 | -0.9% +/- 1.1  |
| envidioso     | 91.6% +/- 0.8 | 92.9% +/- 0.8 | -1.3% +/- 0.9  |
| pool          | 75.1% +/- 0.8 | 82.2% +/- 0.5 | -7.1% +/- 0.8  |

## Verdict

Verdict: drop

Refuted: tuned on v2, the bot gains +3.0% over untuned odds2 but loses 7.1% +/- 0.8 of partidos to odds-tuned-1 over the pool. It wins big against smart-tuned-1 (+13.9%) and loses big against caller (-17.6%), sheriff (-14.7%) and prolijo (-22.1%): tables built from odds self-play read the cantos as odds-tuned-1 sings them, so against rivals who sing differently the signal misleads and no global bar fixes it. Next: build v2 from games against the pool (note 0011).

Note: tables2.json was rebuilt from pool games for note 0011, so odds2-tuned-1..3 no longer replay these results; rebuild with `pnpm lab tables --version 2 --bot odds-tuned-1` to reproduce.
