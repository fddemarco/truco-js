# 0005 pimc-cards

2026-12-14

## Hypothesis

Sampling search at the moments the champion would play a card (over every legal move, 128 deals weighted by how well they explain the rival's moves) beats the champion by at least 1% of partidos over the pool, within 5 ms per decision at the p95.

## Command

```
pnpm lab eval pimc:samples=128,search=cards --vs champion --ladder 1000,3000 --hypothesis 'Sampling search at the moments the champion would play a card (over every legal move, 128 deals weighted by how well they explain the rival'\''s moves) beats the champion by at least 1% of partidos over the pool, within 5 ms per decision at the p95.' --slug pimc-cards
```

## Results

**pimc:samples=128,search=cards vs champion: +1.4% +/- 0.4 (better)**, partidos won, paired over the pool

1,000 duplicate partido pairs per opponent, seed 1, target 30, 130.2 s. ms per decision: pimc:samples=128,search=cards mean 0.5911, p50 0.0022, p95 2.1185; champion mean 0.0008, p50 0.0006, p95 0.0012.

| Opponent          | pimc:samples=128,search=cards | champion       | Difference    |
| ----------------- | ----------------------------- | -------------- | ------------- |
| smart-tuned-1     | 60.7% +/- 1.4                 | 54.0% +/- 1.1  | +6.6% +/- 1.6 |
| threshold-tuned-1 | 78.0% +/- 1.6                 | 68.5% +/- 1.7  | +9.6% +/- 1.7 |
| caller            | 78.5% +/- 1.6                 | 83.5% +/- 1.5  | -5.1% +/- 1.5 |
| sheriff           | 79.9% +/- 1.6                 | 80.8% +/- 1.5  | -0.9% +/- 1.5 |
| mentiroso         | 86.9% +/- 1.4                 | 86.2% +/- 1.4  | +0.7% +/- 1.4 |
| random            | 92.5% +/- 1.1                 | 94.2% +/- 1.0  | -1.7% +/- 0.9 |
| envidioso         | 95.5% +/- 0.9                 | 94.0% +/- 1.0  | +1.4% +/- 0.8 |
| ahorrativo        | 98.0% +/- 0.6                 | 95.0% +/- 0.9  | +2.9% +/- 0.8 |
| prolijo           | 98.0% +/- 0.6                 | 97.3% +/- 0.7  | +0.8% +/- 0.6 |
| cauteloso         | 100.0% +/- 0.0                | 100.0% +/- 0.0 | 0.0% +/- 0.0  |
| pool              | 86.8% +/- 0.6                 | 85.4% +/- 0.6  | +1.4% +/- 0.4 |

### Head to head

`pnpm lab eval pimc:samples=128,search=cards --pool champion --ladder 2000`: 63.4% +/- 1.0 of partidos against odds-tuned-1.

### How it got here (exploratory runs, `--metric mano`, 1,000 pairs)

Searching every decision lost to the champion (-0.21 +/- 0.13 points per mano at 16 samples, -0.14 at 64), and so did weighting deals by the rival's moves alone (-0.28 at surprise 0.05). Searching only the cantos lost too (-0.28). Searching where the champion would play a card, over every legal move, won (+0.086 +/- 0.026), which is what this note tests.

## Verdict

Verdict: keep

Kept and promoted: +1.4% +/- 0.4 of partidos over the champion over the pool and 63.4% +/- 1.0 head to head, at 2.1 ms per decision at the p95 (0.6 ms mean) in Node. The search pays where the champion would play a card: it can sing truco or envido instead when the sampled deals say so, and play the better card. Searching answers to cantos loses: most likely strategy fusion (the rollouts call and fold as if they could see the rival's cards), so cantos stay with the odds bot. Weakest: caller (-5.1%), which accepts every truco.
