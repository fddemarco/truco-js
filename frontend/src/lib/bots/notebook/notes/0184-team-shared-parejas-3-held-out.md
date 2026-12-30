# 0184 team-shared-parejas-3-held-out

2026-12-29

## Hypothesis

On fresh deals the wide team-shared-parejas-3 gains at least 1% over the held-out teams on team-shared-parejas-2, the current champion, and beats it at least 55% head to head.

## Command

```
pnpm lab team compare team-shared-parejas-3 --vs team-shared-parejas-2 --share 1 --players 4 --units 1000 --seed 21000 --rows 1 --slug team-shared-parejas-3-held-out --hypothesis 'On fresh deals the wide team-shared-parejas-3 gains at least 1% over the held-out teams on team-shared-parejas-2, the current champion, and beats it at least 55% head to head.'
```

## Results

2 v 2, 1,000 duplicate partido pairs per opponent, seed 21000. Pool: 13 teams; held out: local-tuned-table@oracle, local-farolero-table@oracle, local-callado-table@oracle+local-farolero-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                   | Pool  | vs team-shared-parejas-2 | Held out | vs team-shared-parejas-2 | Worst held out                 | Without señas | vs team-shared-parejas-2 | Against team-shared-parejas-2 | p95 ms |
| --------------------- | ----- | ------------------------ | -------- | ------------------------ | ------------------------------ | ------------- | ------------------------ | ----------------------------- | ------ |
| team-shared-parejas-3 | 93.4% | +4.3% +/- 0.5            | 88.8%    | +3.9% +/- 0.7            | local-tuned-table@oracle 86.3% | 92.1%         | +4.2% +/- 0.5            | 69.5%                         | 0.029  |

120 s.

## Verdict

Verdict: keep

Holds on fresh deals: +4.3% +/- 0.5 over the pool, +3.9% +/- 0.7 held out, +6.5% +/- 1.5 against the search bot, and 69.5% head to head. To be promoted.
