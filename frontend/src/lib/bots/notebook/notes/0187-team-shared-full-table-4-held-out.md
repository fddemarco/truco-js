# 0187 team-shared-full-table-4-held-out

2026-12-29

## Hypothesis

On fresh deals the hour against stronger rivals (team-shared-full-table-4) gains at least 1% over the held-out teams on team-shared-full-table-2, the current champion, beats it at least 57% head to head, and does no worse than the net it started from (team-shared-full-table-3).

## Command

```
pnpm lab team compare 'team-shared-full-table-3;team-shared-full-table-4' --vs team-shared-full-table-2 --share 1 --players 6 --units 700 --seed 21000 --rows 1 --slug team-shared-full-table-4-held-out --hypothesis 'On fresh deals the hour against stronger rivals (team-shared-full-table-4) gains at least 1% over the held-out teams on team-shared-full-table-2, the current champion, beats it at least 57% head to head, and does no worse than the net it started from (team-shared-full-table-3).'
```

## Results

3 v 3, 700 duplicate match pairs per opponent, seed 21000. Pool: 13 teams; held out: local-tuned-table@oracle, local-bluff-caller-table@oracle, local-quiet-table@oracle+local-bluff-caller-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                      | Pool  | vs team-shared-full-table-2 | Held out | vs team-shared-full-table-2 | Worst held out                   | Without signals | vs team-shared-full-table-2 | Against team-shared-full-table-2 | p95 ms |
| ------------------------ | ----- | --------------------------- | -------- | --------------------------- | -------------------------------- | --------------- | --------------------------- | -------------------------------- | ------ |
| team-shared-full-table-3 | 94.5% | +0.6% +/- 0.4               | 91.5%    | -0.4% +/- 0.7               | planner:samples=16,share=1 89.0% | 93.6%           | +0.2% +/- 0.4               | 56.6%                            | 0.030  |
| team-shared-full-table-4 | 94.0% | +0.1% +/- 0.4               | 91.8%    | -0.1% +/- 0.7               | local-tuned-table@oracle 90.0%   | 93.2%           | -0.1% +/- 0.4               | 60.0%                            | 0.030  |

310 s.

## Verdict

Verdict: iterate

Head to head as predicted for the second net (60.0%, the first 56.6%), but neither gains over the held-out teams: under the rule of +1%, not promoted yet.
