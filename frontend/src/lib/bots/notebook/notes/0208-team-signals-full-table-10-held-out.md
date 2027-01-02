# 0208 team-signals-full-table-10-held-out

2026-12-30

## Hypothesis

On fresh deals the net trained against those that share their cards beats the champion, team-signals-full-table-9, at least 53% head to head, and loses no more than 1% over the held-out teams.

## Command

```
pnpm lab team compare team-signals-full-table-10 --vs team-signals-full-table-9 --players 6 --units 700 --seed 83000 --rows 1 --slug team-signals-full-table-10-held-out --hypothesis 'On fresh deals the net trained against those that share their cards beats the champion, team-signals-full-table-9, at least 53% head to head, and loses no more than 1% over the held-out teams.'
```

## Results

3 v 3, 700 duplicate match pairs per opponent, seed 83000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                        | Pool  | vs team-signals-full-table-9 | Held out | vs team-signals-full-table-9 | Worst held out                   | Without signals | vs team-signals-full-table-9 | Against team-signals-full-table-9 | p95 ms |
| -------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-10 | 87.5% | -3.5% +/- 0.6                | 86.0%    | -2.3% +/- 0.7                | planner:samples=16,share=0 77.1% | 87.0%           | -2.4% +/- 0.6                | 52.4%                             | 0.024  |

100 s.

## Verdict

Verdict: drop

52.4% head to head, and -2.3% +/- 0.7 over the held-out teams: more than the 1% allowed.
