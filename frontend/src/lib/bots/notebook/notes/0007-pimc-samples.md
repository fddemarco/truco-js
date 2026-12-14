# 0007 pimc-samples

2026-12-14

## Hypothesis

PIMC strength saturates early: 32 samples play within 0.5% of partidos of 128 samples over the pool, at a quarter of the time.

## Command

```
pnpm lab eval pimc:samples=32,search=cards --vs pimc-cards --pool caller,sheriff,mentiroso,envidioso,odds-tuned-1 --ladder 1000 --slug pimc-samples --hypothesis 'PIMC strength saturates early: 32 samples play within 0.5% of partidos of 128 samples over the pool, at a quarter of the time.'
```

## Results

**pimc:samples=32,search=cards vs pimc-cards: -0.9% +/- 0.6 (worse)**, partidos won, paired over the pool

1,000 duplicate partido pairs per opponent, seed 1, target 30, 80.5 s. ms per decision: pimc:samples=32,search=cards mean 0.1419, p50 0.0020, p95 0.4756; pimc-cards mean 0.5720, p50 0.0027, p95 1.9221.

| Opponent     | pimc:samples=32,search=cards | pimc-cards    | Difference    |
| ------------ | ---------------------------- | ------------- | ------------- |
| odds-tuned-1 | 60.9% +/- 1.4                | 62.9% +/- 1.4 | -2.0% +/- 1.4 |
| caller       | 77.8% +/- 1.6                | 78.6% +/- 1.6 | -0.8% +/- 1.2 |
| sheriff      | 78.8% +/- 1.6                | 79.7% +/- 1.6 | -0.9% +/- 1.4 |
| mentiroso    | 85.8% +/- 1.4                | 86.7% +/- 1.4 | -0.9% +/- 1.3 |
| envidioso    | 95.8% +/- 0.9                | 95.5% +/- 0.9 | +0.3% +/- 0.6 |
| pool         | 79.8% +/- 0.9                | 80.7% +/- 0.8 | -0.9% +/- 0.6 |

## Verdict

Verdict: drop

Refuted: 32 samples lose 0.9% +/- 0.6 of partidos to 128 over the pool, more than the 0.5% allowed, at a quarter of the time (p95 0.48 ms vs 1.92 ms). The search has not saturated at 32; note 0008 tries 512.
