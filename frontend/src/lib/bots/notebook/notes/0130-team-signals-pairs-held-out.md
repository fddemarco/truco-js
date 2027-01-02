# 0130 team-signals-pairs-held-out

2026-12-28

## Hypothesis

On fresh deals the new net beats the one it replaces by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-signals-pairs --vs team-deep-pairs --players 4 --units 500 --seed 5000 --rows 1 --slug team-signals-pairs-held-out --hypothesis 'On fresh deals the new net beats the one it replaces by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

2 v 2, 500 duplicate match pairs per opponent, seed 5000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                | Pool  | vs team-deep-pairs | Held out | vs team-deep-pairs | Worst held out                   | Without signals | vs team-deep-pairs | Against team-deep-pairs | p95 ms |
| ------------------ | ----- | ------------------ | -------- | ------------------ | -------------------------------- | --------------- | ------------------ | ----------------------- | ------ |
| team-signals-pairs | 88.7% | +2.8% +/- 0.8      | 84.5%    | +2.2% +/- 1.0      | planner:samples=16,share=0 70.9% | 87.1%           | +2.8% +/- 0.8      | 59.1%                   | 0.008  |

48 s.

## Verdict

Verdict: keep

Hypothesis refuted: +2.2% +/- 1.0 over the held-out teams, not 5%, with nothing gained against the search bot (+0.0% +/- 3.1) and about 4% lost against local-envido-lover-table. It wins 59.1% head to head. Both bots play under the rule for decided hands. Promoted.
