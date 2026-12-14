# 0002 bluff-callers

2026-12-14

## Hypothesis

The champion's edge over mentiroso comes from presets that fold: against bots that call bluffs (caller, sheriff) it drops under 50%.

## Command

```
pnpm lab eval champion --vs mentiroso --pool caller,sheriff --hypothesis 'The champion'\''s edge over mentiroso comes from presets that fold: against bots that call bluffs (caller, sheriff) it drops under 50%.' --slug bluff-callers
```

## Results

**champion vs mentiroso: +16.9% +/- 1.2 (better)**, partidos won, paired over the pool

2,000 duplicate partido pairs per opponent, seed 1, target 30, 0.4 s. ms per decision: champion mean 0.0003, p50 0.0001, p95 0.0003; mentiroso mean 0.0002, p50 0.0001, p95 0.0002.

| Opponent | champion      | mentiroso     | Difference     |
| -------- | ------------- | ------------- | -------------- |
| caller   | 54.6% +/- 0.9 | 47.5% +/- 1.1 | +7.1% +/- 1.4  |
| sheriff  | 58.8% +/- 1.1 | 32.1% +/- 1.2 | +26.7% +/- 1.6 |
| pool     | 56.7% +/- 0.8 | 39.8% +/- 0.9 | +16.9% +/- 1.2 |

## Verdict

Verdict: drop

Hypothesis refuted, which is good news: against caller and sheriff, which accept truco with a 1-4 and envido with 20-24, the champion still wins 54.6% and 58.8% (+16.8% +/- 1.0 over mentiroso). Its bluffs are not just an exploit of folders. caller and sheriff join the baseline pool from now on.
