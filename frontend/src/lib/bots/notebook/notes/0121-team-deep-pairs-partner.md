# 0121 team-deep-pairs-partner

2026-12-26

## Hypothesis

One seat of team-deep-pairs with tidy partners wins more than local-sheriff@liar in that seat, over the pool and over held-out teams.

## Command

```
pnpm lab team compare 'team-deep-pairs+local-tidy@live' --vs 'local-sheriff@liar+local-tidy@live' --players 4 --units 300 --seed 6000 --slug team-deep-pairs-partner --hypothesis 'One seat of team-deep-pairs with tidy partners wins more than local-sheriff@liar in that seat, over the pool and over held-out teams.'
```

## Results

2 v 2, 300 duplicate match pairs per opponent, seed 6000. Pool: 14 teams; held out: local-sheriff@partner, local-thrifty@live, local-caller@liar, local-bluffer@liar, local-envido-lover@live, local-bluff-caller@live, local-tuned@partner, local-quiet@liar+local-falta-lover@live, planner:samples=16,share=0.

| Bot                             | Pool  | vs local-sheriff@liar+local-tidy@live | Held out | vs local-sheriff@liar+local-tidy@live | Worst held out                   | Without signals | vs local-sheriff@liar+local-tidy@live | Against local-sheriff@liar+local-tidy@live | p95 ms |
| ------------------------------- | ----- | ------------------------------------- | -------- | ------------------------------------- | -------------------------------- | --------------- | ------------------------------------- | ------------------------------------------ | ------ |
| team-deep-pairs+local-tidy@live | 76.9% | +30.1% +/- 2.0                        | 68.8%    | +24.8% +/- 1.9                        | planner:samples=16,share=0 43.5% | 73.5%           | +30.5% +/- 1.9                        | 79.8%                                      | 0.006  |

9 s.

## Verdict

Verdict: keep

Confirmed: +30.1% +/- 2.0 over the pool and +24.8% +/- 1.9 on the held-out teams, with one tidy partner.
