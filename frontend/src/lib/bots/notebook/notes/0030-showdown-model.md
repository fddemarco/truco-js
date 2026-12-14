# 0030 showdown-model

2026-12-14

## Hypothesis

Supervised (a learned Bayesian reading of the rival): the pure-statistics tables give P(my cards win the mano) from my cards alone. A logistic model that also sees this mano's cantos, the score and the rival memory, trained on the true outcome with the real hidden cards, predicts much better: at least 5% lower log-loss than the calibrated table chance. If so, the rival's behaviour carries information the tables can't, which is what the RL net has to learn.

## Command

```
node src/lib/bots/lab/showdown-model.ts
```

## Results

rl-maniac2-mem against 12 pool bots, 400 partidos each: 230,501 of its decision states, each labelled with whether its cards would win the mano from there (cards-only showdown with the real hidden cards). Logistic regressions fitted on 80%, scored on the other 20%:

| Model                                           | Log-loss (nats) |
| ----------------------------------------------- | --------------- |
| coin flip                                       | 0.6931          |
| base rate                                       | 0.6935          |
| table chance (random play), calibrated          | 0.4770          |
| + this mano's cantos, score, rondas (rl inputs) | 0.4301          |
| + rival memory                                  | 0.4260          |

## Verdict

Verdict: keep

Confirmed: what the rival did cuts the log-loss of "do my cards win" by 10.7% beyond the tables (0.477 to 0.426), and most of it comes from this mano's cantos (9.8%); the memory of earlier manos adds 0.9%. The tables stay pure statistics, and the reading of the rival is a learned model on top of them, as Franco proposed. This model could be an input or an auxiliary head of the RL net (ideas.md); a linear model already gets most of it.
