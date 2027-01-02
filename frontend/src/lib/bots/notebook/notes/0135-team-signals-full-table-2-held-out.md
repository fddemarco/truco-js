# 0135 team-signals-full-table-2-held-out

2026-12-29

## Hypothesis

On fresh deals the net of 3 million matches beats the current champion by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-signals-full-table-2 --vs team-signals-full-table --players 6 --share 0 --units 1000 --seed 12000 --rows 1 --slug team-signals-full-table-2-held-out --hypothesis 'On fresh deals the net of 3 million matches beats the current champion by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

3 v 3, 1,000 duplicate match pairs per opponent, seed 12000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                       | Pool  | vs team-signals-full-table | Held out | vs team-signals-full-table | Worst held out                   | Without signals | vs team-signals-full-table | Against team-signals-full-table | p95 ms |
| ------------------------- | ----- | -------------------------- | -------- | -------------------------- | -------------------------------- | --------------- | -------------------------- | ------------------------------- | ------ |
| team-signals-full-table-2 | 90.4% | +2.9% +/- 0.7              | 88.6%    | +3.7% +/- 0.7              | planner:samples=16,share=0 81.8% | 89.7%           | +2.9% +/- 0.7              | 73.6%                           | 0.008  |

135 s.

## Verdict

Verdict: keep

Hypothesis refuted by its size, +3.7% +/- 0.7 over the held-out teams and not 5%, but 73.6% head to head. Without the search bot the held-out gain is 2.0 points on average, and it loses 4.9% against local-tuned-table@partner. Promoted.
