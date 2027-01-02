# 0199 team-shared-full-table-5-held-out

2026-12-30

## Hypothesis

On fresh deals the long run with the falta penalty gains at least 1% over the held-out teams on the champion, team-shared-full-table-2, and beats it at least 57% head to head.

## Command

```
pnpm lab team compare team-shared-full-table-5 --vs team-shared-full-table-2 --share 1 --players 6 --units 600 --seed 73000 --rows 1 --slug team-shared-full-table-5-held-out --hypothesis 'On fresh deals the long run with the falta penalty gains at least 1% over the held-out teams on the champion, team-shared-full-table-2, and beats it at least 57% head to head.'
```

## Results

3 v 3, 600 duplicate match pairs per opponent, seed 73000. Pool: 13 teams; held out: local-tuned-table@oracle, local-bluff-caller-table@oracle, local-quiet-table@oracle+local-bluff-caller-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                      | Pool  | vs team-shared-full-table-2 | Held out | vs team-shared-full-table-2 | Worst held out                   | Without signals | vs team-shared-full-table-2 | Against team-shared-full-table-2 | p95 ms |
| ------------------------ | ----- | --------------------------- | -------- | --------------------------- | -------------------------------- | --------------- | --------------------------- | -------------------------------- | ------ |
| team-shared-full-table-5 | 95.1% | +1.0% +/- 0.4               | 90.6%    | -0.8% +/- 0.8               | planner:samples=16,share=1 81.7% | 93.8%           | +0.3% +/- 0.4               | 59.7%                            | 0.029  |

87 s.

## Verdict

Verdict: iterate

Head to head as predicted (59.7%), but -0.8% +/- 0.8 held out: +0.2 to +2.3% against four of the five rule teams, -0.3% against the other, and -7.8% +/- 2.2 against the search bot.
