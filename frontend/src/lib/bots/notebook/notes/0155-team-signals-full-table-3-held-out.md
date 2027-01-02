# 0155 team-signals-full-table-3-held-out

2026-12-29

## Hypothesis

On fresh deals the new net loses nothing to the current champion over the held-out teams, whose bots pay a falta like a plain envido, and beats it head to head.

## Command

```
pnpm lab team compare team-signals-full-table-3 --vs team-signals-full-table-2 --players 6 --units 1000 --rows 1 --seed 19000 --slug team-signals-full-table-3-held-out --hypothesis 'On fresh deals the new net loses nothing to the current champion over the held-out teams, whose bots pay a falta like a plain envido, and beats it head to head.'
```

## Results

3 v 3, 1,000 duplicate match pairs per opponent, seed 19000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                       | Pool  | vs team-signals-full-table-2 | Held out | vs team-signals-full-table-2 | Worst held out                   | Without signals | vs team-signals-full-table-2 | Against team-signals-full-table-2 | p95 ms |
| ------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-3 | 89.9% | -0.5% +/- 0.5                | 87.0%    | -1.4% +/- 0.6                | planner:samples=16,share=0 72.8% | 88.7%           | -0.9% +/- 0.6                | 59.6%                             | 0.007  |

70 s.

## Verdict

Verdict: keep

Refuted in part: -1.4% +/- 0.6 over the held-out teams, nearly all of it against the search bot (-8.5% +/- 2.1), and 59.6% head to head.
