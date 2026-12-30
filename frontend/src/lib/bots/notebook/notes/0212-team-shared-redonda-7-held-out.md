# 0212 team-shared-redonda-7-held-out

2026-12-30

## Hypothesis

On fresh deals the net that also met nets with señas loses nothing over the held-out teams on the champion, team-shared-redonda-6, and beats it at least 51% head to head.

## Command

```
pnpm lab team compare team-shared-redonda-7 --vs team-shared-redonda-6 --share 1 --players 6 --units 700 --seed 87000 --rows 1 --slug team-shared-redonda-7-held-out --hypothesis 'On fresh deals the net that also met nets with señas loses nothing over the held-out teams on the champion, team-shared-redonda-6, and beats it at least 51% head to head.'
```

## Results

3 v 3, 700 duplicate partido pairs per opponent, seed 87000. Pool: 13 teams; held out: local-tuned-table@oracle, local-farolero-table@oracle, local-callado-table@oracle+local-farolero-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                   | Pool  | vs team-shared-redonda-6 | Held out | vs team-shared-redonda-6 | Worst held out                   | Without señas | vs team-shared-redonda-6 | Against team-shared-redonda-6 | p95 ms |
| --------------------- | ----- | ------------------------ | -------- | ------------------------ | -------------------------------- | ------------- | ------------------------ | ----------------------------- | ------ |
| team-shared-redonda-7 | 94.4% | -0.2% +/- 0.3            | 91.8%    | +0.2% +/- 0.5            | planner:samples=16,share=1 89.8% | 93.7%         | -0.0% +/- 0.3            | 53.9%                         | 0.038  |

90 s.

## Verdict

Verdict: keep

+0.2% +/- 0.5 held out, -0.2% +/- 0.3 over the pool, 53.9% head to head. Promoted: as strong elsewhere, and without the hole.
