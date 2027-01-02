# 0139 team-signals-pairs-2-held-out

2026-12-29

## Hypothesis

On fresh deals the net of 3 million matches beats the current champion by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-signals-pairs-2 --vs team-signals-pairs --players 4 --share 0 --units 1000 --seed 12000 --rows 1 --slug team-signals-pairs-2-held-out --hypothesis 'On fresh deals the net of 3 million matches beats the current champion by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

2 v 2, 1,000 duplicate match pairs per opponent, seed 12000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-signals-pairs | Held out | vs team-signals-pairs | Worst held out                  | Without signals | vs team-signals-pairs | Against team-signals-pairs | p95 ms |
| -------------------- | ----- | --------------------- | -------- | --------------------- | ------------------------------- | --------------- | --------------------- | -------------------------- | ------ |
| team-signals-pairs-2 | 89.9% | +1.7% +/- 0.6         | 87.3%    | +3.5% +/- 0.7         | local-tuned-table@partner 79.0% | 89.3%           | +2.3% +/- 0.6         | 70.8%                      | 0.008  |

51 s.

## Verdict

Verdict: keep

Hypothesis refuted by its size, +3.5% +/- 0.7 over the held-out teams and not 5%, but 70.8% head to head. Without the search bot the held-out gain is 2.2 points on average. Promoted.
