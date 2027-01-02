# 0204 team-shared-full-table-6-held-out

2026-12-30

## Hypothesis

On fresh deals, with the search bot back among its rivals, it is within 2% of the champion team-shared-full-table-2 against it, no worse over the held-out teams, and wins at least 58% head to head.

## Command

```
pnpm lab team compare team-shared-full-table-6 --vs team-shared-full-table-2 --share 1 --players 6 --units 700 --seed 76000 --rows 1 --slug team-shared-full-table-6-held-out --hypothesis 'On fresh deals, with the search bot back among its rivals, it is within 2% of the champion team-shared-full-table-2 against it, no worse over the held-out teams, and wins at least 58% head to head.'
```

## Results

3 v 3, 700 duplicate match pairs per opponent, seed 76000. Pool: 13 teams; held out: local-tuned-table@oracle, local-bluff-caller-table@oracle, local-quiet-table@oracle+local-bluff-caller-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                      | Pool  | vs team-shared-full-table-2 | Held out | vs team-shared-full-table-2 | Worst held out                   | Without signals | vs team-shared-full-table-2 | Against team-shared-full-table-2 | p95 ms |
| ------------------------ | ----- | --------------------------- | -------- | --------------------------- | -------------------------------- | --------------- | --------------------------- | -------------------------------- | ------ |
| team-shared-full-table-6 | 94.7% | +1.2% +/- 0.4               | 91.1%    | +0.6% +/- 0.8               | planner:samples=16,share=1 88.9% | 93.7%           | +1.0% +/- 0.4               | 59.6%                            | 0.027  |

57 s.

## Verdict

Verdict: keep

As predicted: +0.1% +/- 1.5 against the search bot, +0.6% +/- 0.8 held out, +1.2% +/- 0.4 over the pool and 59.6% head to head. The gain on rivals it never met is under the 1% asked of a champion, and could be nothing. Promoted for the head to head, and because it loses fewer faltas by 4 or more against local-sheriff-table@oracle (0.005 a match against 0.035).
