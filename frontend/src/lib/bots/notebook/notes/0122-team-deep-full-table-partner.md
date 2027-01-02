# 0122 team-deep-full-table-partner

2026-12-26

## Hypothesis

One seat of team-deep-full-table with tidy partners wins more than local-sheriff@liar in that seat, over the pool and over held-out teams.

## Command

```
pnpm lab team compare 'team-deep-full-table+local-tidy@live+local-tidy@live' --vs 'local-sheriff@liar+local-tidy@live+local-tidy@live' --players 6 --units 300 --seed 6000 --slug team-deep-full-table-partner --hypothesis 'One seat of team-deep-full-table with tidy partners wins more than local-sheriff@liar in that seat, over the pool and over held-out teams.'
```

## Results

3 v 3, 300 duplicate match pairs per opponent, seed 6000. Pool: 14 teams; held out: local-sheriff@partner, local-thrifty@live, local-caller@liar, local-bluffer@liar, local-envido-lover@live, local-bluff-caller@live, local-tuned@partner, local-quiet@liar+local-falta-lover@live, planner:samples=16,share=0.

| Bot                                                  | Pool  | vs local-sheriff@liar+local-tidy@live+local-tidy@live | Held out | vs local-sheriff@liar+local-tidy@live+local-tidy@live | Worst held out                   | Without signals | vs local-sheriff@liar+local-tidy@live+local-tidy@live | Against local-sheriff@liar+local-tidy@live+local-tidy@live | p95 ms |
| ---------------------------------------------------- | ----- | ----------------------------------------------------- | -------- | ----------------------------------------------------- | -------------------------------- | --------------- | ----------------------------------------------------- | ---------------------------------------------------------- | ------ |
| team-deep-full-table+local-tidy@live+local-tidy@live | 58.1% | +21.5% +/- 1.9                                        | 52.9%    | +18.5% +/- 1.9                                        | planner:samples=16,share=0 36.7% | 59.4%           | +24.8% +/- 2.0                                        | 73.7%                                                      | 0.006  |

11 s.

## Verdict

Verdict: keep

Confirmed: +21.5% +/- 1.9 over the pool and +18.5% +/- 1.9 on the held-out teams, with two tidy partners.
