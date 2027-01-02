# 0219 team-signals-full-table-13-held-out

2026-12-30

## Hypothesis

On fresh deals, after two cycles with its exploiters, it loses no more than 0.5% over the held-out teams on the champion, team-signals-full-table-9, and no less than half of the matches head to head.

## Command

```
pnpm lab team compare team-signals-full-table-13 --vs team-signals-full-table-9 --players 6 --units 700 --seed 96000 --rows 1 --slug team-signals-full-table-13-held-out --hypothesis 'On fresh deals, after two cycles with its exploiters, it loses no more than 0.5% over the held-out teams on the champion, team-signals-full-table-9, and no less than half of the matches head to head.'
```

## Results

3 v 3, 700 duplicate match pairs per opponent, seed 96000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                        | Pool  | vs team-signals-full-table-9 | Held out | vs team-signals-full-table-9 | Worst held out                   | Without signals | vs team-signals-full-table-9 | Against team-signals-full-table-9 | p95 ms |
| -------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-13 | 90.7% | -0.7% +/- 0.5                | 88.0%    | -1.0% +/- 0.6                | planner:samples=16,share=0 75.7% | 89.3%           | -1.0% +/- 0.5                | 51.5%                             | 0.024  |

212 s.

## Verdict

Verdict: iterate

51.5% head to head, but -1.0% +/- 0.6 held out and -0.7% +/- 0.5 over the pool: twice the loss allowed.
