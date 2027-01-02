# 0128 team-signals-full-table-held-out

2026-12-28

## Hypothesis

On fresh deals the new net beats the one it replaces by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-signals-full-table --vs team-deep-full-table --players 6 --units 500 --seed 5000 --rows 1 --slug team-signals-full-table-held-out --hypothesis 'On fresh deals the new net beats the one it replaces by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

3 v 3, 500 duplicate match pairs per opponent, seed 5000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                     | Pool  | vs team-deep-full-table | Held out | vs team-deep-full-table | Worst held out                   | Without signals | vs team-deep-full-table | Against team-deep-full-table | p95 ms |
| ----------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | --------------- | ----------------------- | ---------------------------- | ------ |
| team-signals-full-table | 86.5% | +2.7% +/- 0.9           | 84.3%    | +3.5% +/- 1.0           | planner:samples=16,share=0 64.6% | 85.4%           | +2.5% +/- 0.9           | 58.2%                        | 0.008  |

66 s.

## Verdict

Verdict: keep

Hypothesis refuted: +3.5% +/- 1.0 over the held-out teams, not 5%. It is still ahead on both averages and wins 58.2% head to head. Both bots play under the rule for decided hands, which mends part of what the old champion did wrong. Promoted.
