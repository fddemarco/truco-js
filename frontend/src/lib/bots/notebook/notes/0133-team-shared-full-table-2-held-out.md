# 0133 team-shared-full-table-2-held-out

2026-12-29

## Hypothesis

On fresh deals the net of 3 million matches beats the current champion by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-shared-full-table-2 --vs team-shared-full-table --players 6 --share 1 --units 1000 --seed 12000 --rows 1 --slug team-shared-full-table-2-held-out --hypothesis 'On fresh deals the net of 3 million matches beats the current champion by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

3 v 3, 1,000 duplicate match pairs per opponent, seed 12000. Pool: 13 teams; held out: local-tuned-table@oracle, local-bluff-caller-table@oracle, local-quiet-table@oracle+local-bluff-caller-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                      | Pool  | vs team-shared-full-table | Held out | vs team-shared-full-table | Worst held out                   | Without signals | vs team-shared-full-table | Against team-shared-full-table | p95 ms |
| ------------------------ | ----- | ------------------------- | -------- | ------------------------- | -------------------------------- | --------------- | ------------------------- | ------------------------------ | ------ |
| team-shared-full-table-2 | 94.3% | +5.2% +/- 0.5             | 91.8%    | +8.4% +/- 0.9             | planner:samples=16,share=1 90.3% | 93.6%           | +6.2% +/- 0.5             | 85.0%                          | 0.012  |

60 s.

## Verdict

Verdict: keep

Hypothesis held: +8.4% +/- 0.9 over the held-out teams and 85.0% head to head. Without the search bot, which has a weaker version of itself in the pool, the held-out gain is 6.8% on average. Promoted.
