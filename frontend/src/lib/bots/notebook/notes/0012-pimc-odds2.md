# 0012 pimc-odds2

2026-12-14

## Hypothesis

PIMC searching the card play with odds2-pool-1 in its rollouts (and as its policy elsewhere) beats odds2-pool-1 by at least 1% of partidos over the pool: note 0005's card search gained 1.4% over its rollout bot.

## Command

```
pnpm lab eval pimc-odds2 --vs odds2-pool-1 --seed 1001 --ladder 1000 --pool caller,sheriff,mentiroso,envidioso,ahorrativo,odds-tuned-1,smart-tuned-1,odds2-pool-1 --slug pimc-odds2 --hypothesis 'PIMC searching the card play with odds2-pool-1 in its rollouts (and as its policy elsewhere) beats odds2-pool-1 by at least 1% of partidos over the pool: note 0005'\''s card search gained 1.4% over its rollout bot.'
```

## Results

**pimc-odds2 vs odds2-pool-1: -11.7% +/- 1.0 (worse)**, partidos won, paired over the pool

1,000 duplicate partido pairs per opponent, seed 1001, target 30, 141.1 s. ms per decision: pimc-odds2 mean 1.0142, p50 0.0037, p95 3.6929; odds2-pool-1 mean 0.0015, p50 0.0012, p95 0.0024.

| Opponent      | pimc-odds2    | odds2-pool-1  | Difference     |
| ------------- | ------------- | ------------- | -------------- |
| odds-tuned-1  | 66.3% +/- 1.8 | 65.1% +/- 1.6 | +1.1% +/- 2.0  |
| smart-tuned-1 | 68.6% +/- 1.8 | 72.4% +/- 1.6 | -3.8% +/- 1.8  |
| caller        | 69.7% +/- 1.9 | 90.3% +/- 1.2 | -20.6% +/- 1.8 |
| sheriff       | 70.2% +/- 1.8 | 86.1% +/- 1.4 | -15.8% +/- 1.7 |
| mentiroso     | 70.7% +/- 1.9 | 86.5% +/- 1.4 | -15.8% +/- 2.0 |
| envidioso     | 71.0% +/- 2.0 | 90.8% +/- 1.2 | -19.8% +/- 2.0 |
| ahorrativo    | 81.3% +/- 1.7 | 88.9% +/- 1.3 | -7.6% +/- 1.6  |
| pool          | 71.1% +/- 1.2 | 82.8% +/- 0.9 | -11.7% +/- 1.0 |

## Diagnosis

Screening runs (seed 1001, 500 pairs, pool caller, envidioso, odds-tuned-1): turning off the likelihood weighting (surprise 1) still loses 13.7% +/- 1.9, while searching the cards only (`search: cards_only`, cantos left to odds2-pool-1) wins +1.9% +/- 1.0 (odds-tuned-1 +8.9%, caller +1.3%, envidioso -4.4%). The loss comes from searching cantos: inside the rollouts the rival is odds2-pool-1, which reads my truco as strength and folds, so the search sings into rivals who call (caller -20.6%).

## Verdict

Verdict: iterate

Refuted: -11.7% +/- 1.0 of partidos over the pool. The search sings cantos into a rollout rival that reads them as strength and folds; callers punish it (caller -20.6%). Searching the cards only wins +1.9% +/- 1.0 on a screening pool: note 0013 tests it on the full pool.
