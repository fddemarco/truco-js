# 0013 pimc-odds2-cards-only

2026-12-14

## Hypothesis

PIMC over the cards only (cantos left to odds2-pool-1), with odds2-pool-1 in the rollouts, beats odds2-pool-1 by at least 1% of partidos over the pool on a fresh seed, within 5 ms per decision at the p95.

## Command

```
pnpm lab eval pimc-odds2-co --vs odds2-pool-1 --seed 2001 --ladder 1000 --pool caller,sheriff,mentiroso,envidioso,ahorrativo,prolijo,odds-tuned-1,smart-tuned-1,pimc-cards --slug pimc-odds2-cards-only --hypothesis 'PIMC over the cards only (cantos left to odds2-pool-1), with odds2-pool-1 in the rollouts, beats odds2-pool-1 by at least 1% of partidos over the pool on a fresh seed, within 5 ms per decision at the p95.'
```

## Results

**pimc-odds2-co vs odds2-pool-1: +0.7% +/- 0.5 (better)**, partidos won, paired over the pool

1,000 duplicate partido pairs per opponent, seed 2001, target 30, 190.7 s. ms per decision: pimc-odds2-co mean 0.6979, p50 0.0031, p95 2.7224; odds2-pool-1 mean 0.0015, p50 0.0011, p95 0.0037.

| Opponent      | pimc-odds2-co | odds2-pool-1  | Difference    |
| ------------- | ------------- | ------------- | ------------- |
| pimc-cards    | 60.7% +/- 1.7 | 55.1% +/- 1.8 | +5.5% +/- 1.8 |
| smart-tuned-1 | 74.7% +/- 1.6 | 71.4% +/- 1.6 | +3.4% +/- 1.4 |
| odds-tuned-1  | 74.8% +/- 1.6 | 66.5% +/- 1.6 | +8.3% +/- 1.6 |
| sheriff       | 86.7% +/- 1.4 | 86.4% +/- 1.4 | +0.3% +/- 1.1 |
| ahorrativo    | 86.9% +/- 1.4 | 88.5% +/- 1.3 | -1.7% +/- 0.9 |
| envidioso     | 87.0% +/- 1.4 | 91.0% +/- 1.2 | -4.0% +/- 1.0 |
| mentiroso     | 87.5% +/- 1.4 | 87.3% +/- 1.4 | +0.1% +/- 1.3 |
| caller        | 90.3% +/- 1.2 | 91.3% +/- 1.2 | -0.9% +/- 0.9 |
| prolijo       | 91.1% +/- 1.2 | 95.4% +/- 0.9 | -4.3% +/- 0.9 |
| pool          | 82.2% +/- 0.8 | 81.4% +/- 0.8 | +0.7% +/- 0.5 |

## Verdict

Verdict: drop

Under the 1% bar: +0.7% +/- 0.5 of partidos over the pool at 450x the time (p95 2.7 ms). Card search pays against strong rivals (odds-tuned-1 +8.3%, pimc-cards +5.5%, smart-tuned-1 +3.4%) and costs against simple ones (prolijo -4.3%, envidioso -4.0%), where the rollout rival model is wrong. odds2-pool-1 stays champion.
