# 0003 smart-tuned

2026-12-14

## Hypothesis

Tuned, heuristic v2 (card play by round, strength counting rounds, score logic) beats the champion by at least 2% of matches over the pool.

## Command

```
pnpm lab tune smart --generations 10 --hypothesis 'Tuned, heuristic v2 (card play by round, strength counting rounds, score logic) beats the champion by at least 2% of matches over the pool.' --slug smart-tuned
```

## Results

Tuned on seed 1; replayed on seed 1001 against the untuned bot.

### smart-tuned-1 (saved; tuning score 0.7488)

`{"envido_sing_threshold":0,"envido_call":"envido","falta_threshold":30,"envido_accept_threshold":26,"envido_raise_threshold":32,"truco_sing_threshold":11,"truco_accept_threshold":7,"truco_raise_threshold":11,"won1_bonus":3,"bluff":0.421,"lead1":"low","lead2":"high","score_logic":1}`

**smart-tuned-1 vs smart: +9.0% +/- 0.4 (better)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 1001, target 30, 0.8 s. ms per decision: smart-tuned-1 mean 0.0002, p50 0.0002, p95 0.0002; smart mean 0.0002, p50 0.0002, p95 0.0002.

| Opponent     | smart-tuned-1  | smart          | Difference     |
| ------------ | -------------- | -------------- | -------------- |
| champion     | 70.0% +/- 1.2  | 48.8% +/- 0.8  | +21.3% +/- 1.4 |
| caller       | 77.7% +/- 1.1  | 50.8% +/- 0.9  | +26.8% +/- 1.3 |
| sheriff      | 77.8% +/- 1.2  | 56.8% +/- 1.1  | +20.9% +/- 1.3 |
| bluffer      | 86.1% +/- 1.0  | 81.2% +/- 1.1  | +4.9% +/- 1.2  |
| envido lover | 91.7% +/- 0.8  | 85.8% +/- 1.0  | +5.9% +/- 1.0  |
| random       | 92.2% +/- 0.8  | 93.7% +/- 0.7  | -1.6% +/- 0.8  |
| thrifty      | 95.2% +/- 0.7  | 94.1% +/- 0.7  | +1.1% +/- 0.7  |
| tidy         | 96.4% +/- 0.6  | 95.0% +/- 0.7  | +1.4% +/- 0.7  |
| cautious     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool         | 87.4% +/- 0.5  | 78.5% +/- 0.4  | +9.0% +/- 0.4  |

### smart-tuned-2 (saved; tuning score 0.7478)

`{"envido_sing_threshold":0,"envido_call":"envido","falta_threshold":30,"envido_accept_threshold":26,"envido_raise_threshold":32,"truco_sing_threshold":10,"truco_accept_threshold":7,"truco_raise_threshold":13,"won1_bonus":5,"bluff":0.494,"lead1":"low","lead2":"low","score_logic":1}`

**smart-tuned-2 vs smart: +8.7% +/- 0.4 (better)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 1001, target 30, 0.8 s. ms per decision: smart-tuned-2 mean 0.0002, p50 0.0002, p95 0.0002; smart mean 0.0002, p50 0.0002, p95 0.0002.

| Opponent     | smart-tuned-2  | smart          | Difference     |
| ------------ | -------------- | -------------- | -------------- |
| champion     | 68.2% +/- 1.2  | 48.8% +/- 0.8  | +19.4% +/- 1.4 |
| sheriff      | 76.6% +/- 1.2  | 56.8% +/- 1.1  | +19.8% +/- 1.3 |
| caller       | 76.8% +/- 1.2  | 50.8% +/- 0.9  | +25.9% +/- 1.3 |
| bluffer      | 85.8% +/- 1.0  | 81.2% +/- 1.1  | +4.5% +/- 1.2  |
| envido lover | 92.5% +/- 0.8  | 85.8% +/- 1.0  | +6.7% +/- 1.0  |
| random       | 92.5% +/- 0.8  | 93.7% +/- 0.7  | -1.2% +/- 0.8  |
| thrifty      | 95.1% +/- 0.7  | 94.1% +/- 0.7  | +1.0% +/- 0.7  |
| tidy         | 96.9% +/- 0.5  | 95.0% +/- 0.7  | +1.9% +/- 0.7  |
| cautious     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool         | 87.1% +/- 0.5  | 78.5% +/- 0.4  | +8.7% +/- 0.4  |

### smart-tuned-3 (saved; tuning score 0.7474)

`{"envido_sing_threshold":0,"envido_call":"envido","falta_threshold":30,"envido_accept_threshold":27,"envido_raise_threshold":32,"truco_sing_threshold":11,"truco_accept_threshold":7,"truco_raise_threshold":11,"won1_bonus":3,"bluff":0.528,"lead1":"low","lead2":"low","score_logic":1}`

**smart-tuned-3 vs smart: +8.9% +/- 0.4 (better)**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 1001, target 30, 0.8 s. ms per decision: smart-tuned-3 mean 0.0002, p50 0.0002, p95 0.0003; smart mean 0.0002, p50 0.0002, p95 0.0002.

| Opponent     | smart-tuned-3  | smart          | Difference     |
| ------------ | -------------- | -------------- | -------------- |
| champion     | 66.4% +/- 1.2  | 48.8% +/- 0.8  | +17.6% +/- 1.4 |
| sheriff      | 77.5% +/- 1.2  | 56.8% +/- 1.1  | +20.6% +/- 1.3 |
| caller       | 77.6% +/- 1.2  | 50.8% +/- 0.9  | +26.8% +/- 1.3 |
| bluffer      | 86.1% +/- 1.0  | 81.2% +/- 1.1  | +4.9% +/- 1.2  |
| envido lover | 92.5% +/- 0.8  | 85.8% +/- 1.0  | +6.8% +/- 0.9  |
| random       | 93.6% +/- 0.7  | 93.7% +/- 0.7  | -0.1% +/- 0.7  |
| thrifty      | 95.3% +/- 0.6  | 94.1% +/- 0.7  | +1.3% +/- 0.7  |
| tidy         | 96.9% +/- 0.5  | 95.0% +/- 0.7  | +1.9% +/- 0.7  |
| cautious     | 100.0% +/- 0.0 | 100.0% +/- 0.0 | 0.0% +/- 0.0   |
| pool         | 87.3% +/- 0.5  | 78.5% +/- 0.4  | +8.9% +/- 0.4  |

### Against the champion (same seed as the replay)

`pnpm lab eval smart-tuned-1 --vs champion`: **+7.0% +/- 0.4 of matches won over the champion, paired over the pool**, better against every opponent but random (even) and cautious (both 100%): caller +21.3%, sheriff +17.8%, bluffer +6.6%, envido lover +6.9%.

## Verdict

Verdict: keep

Kept smart-tuned-1: +9.0% +/- 0.4 over untuned smart and +7.0% +/- 0.4 over the champion, paired over the pool on a fresh seed; the gain is largest against the bluff callers (+21% vs caller, +18% vs sheriff). Tuning kept score_logic on in every top config, chose a low lead in the first round, falta envido from 30, and halved the bluff rate (0.42-0.53 from 0.82): with strength counting rounds, it needs fewer bluffs.
