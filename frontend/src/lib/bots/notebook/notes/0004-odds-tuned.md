# 0004 odds-tuned

2026-12-14

## Hypothesis

Deciding every canto on the win-chance tables (Franco's ask), tuned, beats the champion (smart-tuned-1) by at least 2% of partidos over the pool.

## Command

```
pnpm lab tune odds --generations 10 --hypothesis 'Deciding every canto on the win-chance tables (Franco'\''s ask), tuned, beats the champion (smart-tuned-1) by at least 2% of partidos over the pool.' --slug odds-tuned
```

## Results

Tuned on seed 1; replayed on seed 1001 against the untuned bot.

### odds-tuned-1 (saved; tuning score 0.7071)

`{"envido_sing":0.329,"envido_accept":0.682,"envido_raise":0.958,"falta":0.93,"envido_bluff":0.425,"truco_sing":0.713,"truco_accept":0.306,"truco_raise":0.642,"bluff":0.284,"lead1":"low","lead2":"low"}`

**odds-tuned-1 vs odds: +6.8% +/- 0.4 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 1.5 s. ms per decision: odds-tuned-1 mean 0.0008, p50 0.0006, p95 0.0013; odds mean 0.0008, p50 0.0007, p95 0.0014.

| Opponent          | odds-tuned-1   | odds           | Difference     |
| ----------------- | -------------- | -------------- | -------------- |
| champion          | 53.1% +/- 0.8  | 44.6% +/- 1.1  | +8.6% +/- 1.3  |
| threshold-tuned-1 | 68.8% +/- 1.2  | 60.8% +/- 1.2  | +8.0% +/- 1.3  |
| sheriff           | 80.3% +/- 1.1  | 70.4% +/- 1.2  | +9.8% +/- 1.2  |
| caller            | 83.7% +/- 1.0  | 85.5% +/- 1.0  | -1.9% +/- 1.0  |
| mentiroso         | 86.1% +/- 1.0  | 71.7% +/- 1.2  | +14.4% +/- 1.3 |
| envidioso         | 92.0% +/- 0.8  | 85.5% +/- 1.0  | +6.4% +/- 1.1  |
| random            | 92.5% +/- 0.8  | 81.3% +/- 1.2  | +11.3% +/- 1.2 |
| ahorrativo        | 94.5% +/- 0.7  | 83.9% +/- 1.0  | +10.6% +/- 1.0 |
| prolijo           | 96.4% +/- 0.6  | 95.9% +/- 0.6  | +0.4% +/- 0.6  |
| cauteloso         | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool              | 84.7% +/- 0.4  | 78.0% +/- 0.5  | +6.8% +/- 0.4  |

### odds-tuned-2 (saved; tuning score 0.6974)

`{"envido_sing":0.382,"envido_accept":0.684,"envido_raise":0.949,"falta":0.931,"envido_bluff":0.42,"truco_sing":0.685,"truco_accept":0.293,"truco_raise":0.636,"bluff":0.355,"lead1":"low","lead2":"high"}`

**odds-tuned-2 vs odds: +6.6% +/- 0.4 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 1.5 s. ms per decision: odds-tuned-2 mean 0.0008, p50 0.0007, p95 0.0014; odds mean 0.0008, p50 0.0007, p95 0.0014.

| Opponent          | odds-tuned-2   | odds           | Difference     |
| ----------------- | -------------- | -------------- | -------------- |
| champion          | 52.0% +/- 0.8  | 44.6% +/- 1.1  | +7.4% +/- 1.3  |
| threshold-tuned-1 | 68.2% +/- 1.2  | 60.8% +/- 1.2  | +7.4% +/- 1.3  |
| sheriff           | 80.4% +/- 1.1  | 70.4% +/- 1.2  | +10.0% +/- 1.2 |
| caller            | 83.8% +/- 1.0  | 85.5% +/- 1.0  | -1.7% +/- 1.0  |
| mentiroso         | 84.9% +/- 1.0  | 71.7% +/- 1.2  | +13.2% +/- 1.2 |
| random            | 92.6% +/- 0.8  | 81.3% +/- 1.2  | +11.3% +/- 1.2 |
| envidioso         | 92.6% +/- 0.8  | 85.5% +/- 1.0  | +7.1% +/- 1.0  |
| ahorrativo        | 94.6% +/- 0.7  | 83.9% +/- 1.0  | +10.7% +/- 1.0 |
| prolijo           | 96.6% +/- 0.5  | 95.9% +/- 0.6  | +0.7% +/- 0.6  |
| cauteloso         | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool              | 84.6% +/- 0.4  | 78.0% +/- 0.5  | +6.6% +/- 0.4  |

### odds-tuned-3 (saved; tuning score 0.6957)

`{"envido_sing":0.363,"envido_accept":0.681,"envido_raise":0.937,"falta":0.929,"envido_bluff":0.418,"truco_sing":0.642,"truco_accept":0.315,"truco_raise":0.571,"bluff":0.29,"lead1":"low","lead2":"low"}`

**odds-tuned-3 vs odds: +6.7% +/- 0.5 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1001, target 30, 1.7 s. ms per decision: odds-tuned-3 mean 0.0009, p50 0.0007, p95 0.0015; odds mean 0.0010, p50 0.0009, p95 0.0018.

| Opponent          | odds-tuned-3   | odds           | Difference     |
| ----------------- | -------------- | -------------- | -------------- |
| champion          | 53.6% +/- 0.9  | 44.6% +/- 1.1  | +9.0% +/- 1.4  |
| threshold-tuned-1 | 68.3% +/- 1.2  | 60.8% +/- 1.2  | +7.4% +/- 1.3  |
| sheriff           | 80.7% +/- 1.1  | 70.4% +/- 1.2  | +10.3% +/- 1.2 |
| caller            | 84.0% +/- 1.0  | 85.5% +/- 1.0  | -1.5% +/- 1.0  |
| mentiroso         | 85.6% +/- 1.0  | 71.7% +/- 1.2  | +13.9% +/- 1.3 |
| envidioso         | 92.7% +/- 0.8  | 85.5% +/- 1.0  | +7.1% +/- 1.0  |
| random            | 92.9% +/- 0.8  | 81.3% +/- 1.2  | +11.7% +/- 1.2 |
| ahorrativo        | 93.2% +/- 0.8  | 83.9% +/- 1.0  | +9.3% +/- 1.0  |
| prolijo           | 96.0% +/- 0.6  | 95.9% +/- 0.6  | +0.1% +/- 0.6  |
| cauteloso         | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool              | 84.7% +/- 0.5  | 78.0% +/- 0.5  | +6.7% +/- 0.5  |

### Against the champion (same seed as the replay)

`pnpm lab eval odds-tuned-1 --vs champion`: **+1.3% +/- 0.3 of partidos won over smart-tuned-1, paired over the pool**; the gain is against the callers (caller +7.1%, sheriff +3.8%). Head to head, `pnpm lab eval odds-tuned-1 --pool champion`: 53.6% +/- 0.8.

## Verdict

Verdict: keep

Kept and promoted odds-tuned-1, though under the hypothesis's 2%: +1.3% +/- 0.3 over the champion over the pool and 53.6% +/- 0.8 head to head, both clear of 0. Deciding on the tables' win chances instead of card thresholds helps most against bots that call (caller +7.1%). Tuned bars: sing envido from a 33% chance, accept it from 68%, accept truco from 31%, sing it from 71%, bluff truco 28% and envido 42% of the time.
