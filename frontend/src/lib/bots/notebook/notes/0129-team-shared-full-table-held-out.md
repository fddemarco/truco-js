# 0129 team-shared-full-table-held-out

2026-12-28

## Hypothesis

On fresh deals the new net beats the one it replaces by at least 5% of matches over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-shared-full-table --vs team-deep-full-table --players 6 --share 1 --units 500 --seed 5000 --rows 1 --slug team-shared-full-table-held-out --hypothesis 'On fresh deals the new net beats the one it replaces by at least 5% of matches over the held-out teams, and head to head.'
```

## Results

3 v 3, 500 duplicate match pairs per opponent, seed 5000. Pool: 13 teams; held out: local-tuned-table@oracle, local-bluff-caller-table@oracle, local-quiet-table@oracle+local-bluff-caller-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                    | Pool  | vs team-deep-full-table | Held out | vs team-deep-full-table | Worst held out                   | Without signals | vs team-deep-full-table | Against team-deep-full-table | p95 ms |
| ---------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | --------------- | ----------------------- | ---------------------------- | ------ |
| team-shared-full-table | 88.3% | +23.3% +/- 1.4          | 83.4%    | +20.0% +/- 1.6          | planner:samples=16,share=1 72.9% | 86.9%           | +22.5% +/- 1.3          | 76.8%                        | 0.029  |

54 s.

## Verdict

Verdict: keep

Hypothesis held: +20.0% +/- 1.6 over the held-out teams and 76.8% head to head. The old champion doesn't see its partners' cards, so most of the gap can come from seeing them. Promoted as the kind that shares its cards.
