# 0200 team-shared-parejas-4-held-out

2026-12-30

## Hypothesis

On fresh deals it keeps what team-shared-parejas-3 gained on the champion, team-shared-parejas-2: at least 3% over the held-out teams and 65% head to head.

## Command

```
pnpm lab team compare team-shared-parejas-4 --vs team-shared-parejas-2 --share 1 --players 4 --units 600 --seed 73000 --rows 1 --slug team-shared-parejas-4-held-out --hypothesis 'On fresh deals it keeps what team-shared-parejas-3 gained on the champion, team-shared-parejas-2: at least 3% over the held-out teams and 65% head to head.'
```

## Results

2 v 2, 600 duplicate partido pairs per opponent, seed 73000. Pool: 13 teams; held out: local-tuned-table@oracle, local-farolero-table@oracle, local-callado-table@oracle+local-farolero-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                   | Pool  | vs team-shared-parejas-2 | Held out | vs team-shared-parejas-2 | Worst held out                 | Without señas | vs team-shared-parejas-2 | Against team-shared-parejas-2 | p95 ms |
| --------------------- | ----- | ------------------------ | -------- | ------------------------ | ------------------------------ | ------------- | ------------------------ | ----------------------------- | ------ |
| team-shared-parejas-4 | 93.9% | +4.7% +/- 0.7            | 87.8%    | +3.3% +/- 1.0            | local-tuned-table@oracle 85.8% | 92.2%         | +4.3% +/- 0.6            | 71.3%                         | 0.029  |

75 s.

## Verdict

Verdict: keep

Over the champion on fresh deals: +4.7% +/- 0.7 over the pool, +3.3% +/- 1.0 held out, +3.8% +/- 2.3 against the search bot, 71.3% head to head. Promoted.
