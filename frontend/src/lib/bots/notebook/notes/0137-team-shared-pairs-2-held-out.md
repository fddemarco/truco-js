# 0137 team-shared-pairs-2-held-out

2026-12-29

## Hypothesis

On fresh deals the net of 3 million matches beats the current champion by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-shared-pairs-2 --vs team-shared-pairs --players 4 --share 1 --units 1000 --seed 12000 --rows 1 --slug team-shared-pairs-2-held-out --hypothesis 'On fresh deals the net of 3 million matches beats the current champion by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

2 v 2, 1,000 duplicate match pairs per opponent, seed 12000. Pool: 13 teams; held out: local-tuned-table@oracle, local-bluff-caller-table@oracle, local-quiet-table@oracle+local-bluff-caller-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                 | Pool  | vs team-shared-pairs | Held out | vs team-shared-pairs | Worst held out                 | Without signals | vs team-shared-pairs | Against team-shared-pairs | p95 ms |
| ------------------- | ----- | -------------------- | -------- | -------------------- | ------------------------------ | --------------- | -------------------- | ------------------------- | ------ |
| team-shared-pairs-2 | 89.2% | +2.0% +/- 0.5        | 84.6%    | +3.6% +/- 0.7        | local-tuned-table@oracle 81.0% | 87.8%           | +2.4% +/- 0.4        | 68.0%                     | 0.010  |

77 s.

## Verdict

Verdict: keep

Hypothesis refuted by its size, +3.6% +/- 0.7 over the held-out teams and not 5%, but 68.0% head to head. Without the search bot the held-out gain is 1.4 points on average. Promoted.
