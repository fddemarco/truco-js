# 0006 pimc-answers

2026-12-14

## Hypothesis

Search loses on answers to cantos (note 0005) mostly through raises: in rollouts the rival is the odds bot, which folds to a retruco or a raised envido far more than real opponents. Searching answers between quiero and no quiero only loses at least 0.2 points per mano less than searching every answer. (Exploratory runs before this note, 1,000 mano pairs vs odds-tuned-1 over caller, sheriff, mentiroso, envidioso: search=cantos -0.505 +/- 0.170 without the rival-move weighting and -0.487 +/- 0.172 with it; search=answers -0.492, also with surprise 0.01 (-0.505) and 1 (-0.504); search=sings -0.118 +/- 0.121; search=cards +0.071 +/- 0.031. The weighting makes no difference, so belief over the rival's cards is not the problem.)

## Command

```
pnpm lab eval pimc:samples=64,search=answers,no_raise=1 --vs pimc:samples=64,search=answers --pool caller,sheriff,mentiroso,envidioso --metric mano --ladder 1000 --slug pimc-answers --hypothesis 'Search loses on answers to cantos (note 0005) mostly through raises: in rollouts the rival is the odds bot, which folds to a retruco or a raised envido far more than real opponents. Searching answers between quiero and no quiero only loses at least 0.2 points per mano less than searching every answer. (Exploratory runs before this note, 1,000 mano pairs vs odds-tuned-1 over caller, sheriff, mentiroso, envidioso: search=cantos -0.505 +/- 0.170 without the rival-move weighting and -0.487 +/- 0.172 with it; search=answers -0.492, also with surprise 0.01 (-0.505) and 1 (-0.504); search=sings -0.118 +/- 0.121; search=cards +0.071 +/- 0.031. The weighting makes no difference, so belief over the rival'\''s cards is not the problem.)'
```

## Results

**pimc:samples=64,search=answers,no_raise=1 vs pimc:samples=64,search=answers: +0.320 +/- 0.133 (better)**, points per mano, paired over the pool

1,000 duplicate mano pairs per opponent, seed 1, target 30, 2.2 s. ms per decision: pimc:samples=64,search=answers,no_raise=1 mean 0.1074, p50 0.0009, p95 0.5545; pimc:samples=64,search=answers mean 0.1854, p50 0.0009, p95 1.1997.

| Opponent  | pimc:samples=64,search=answers,no_raise=1 | pimc:samples=64,search=answers | Difference       |
| --------- | ----------------------------------------- | ------------------------------ | ---------------- |
| mentiroso | 0.440 +/- 0.136                           | 0.384 +/- 0.209                | +0.056 +/- 0.138 |
| sheriff   | 0.463 +/- 0.147                           | -0.145 +/- 0.228               | +0.609 +/- 0.154 |
| caller    | 0.697 +/- 0.166                           | 0.586 +/- 0.202                | +0.111 +/- 0.116 |
| envidioso | 0.991 +/- 0.162                           | 0.484 +/- 0.319                | +0.506 +/- 0.242 |
| pool      | 0.647 +/- 0.133                           | 0.327 +/- 0.210                | +0.320 +/- 0.133 |

## Verdict

Verdict: keep

Confirmed: dropping raises from the searched answers gains +0.320 +/- 0.133 points per mano over searching every answer, most against sheriff (+0.61) and envidioso (+0.51), which raise and accept with strong hands. Still, quiero/no quiero search alone loses 0.172 +/- 0.045 per mano to the odds bot. The rival-move weighting changes nothing (surprise 0.01, 0.2 and 1 within 0.02). So the loss is the rival model inside the rollouts (the odds bot folds to raises and answers differently from the real opponents), not the belief over their cards. This corrects note 0005's guess of strategy fusion. Answers stay with the odds bot; the next step is a rollout rival that answers like the opponent, or values from the tables instead of rollouts.
