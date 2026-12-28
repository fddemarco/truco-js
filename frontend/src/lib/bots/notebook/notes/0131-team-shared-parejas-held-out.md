# 0131 team-shared-parejas-held-out

2026-12-28

## Hypothesis

On fresh deals the new net beats the one it replaces by at least 5% of partidos over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-shared-parejas --vs team-deep-parejas --players 4 --share 1 --units 500 --seed 5000 --rows 1 --slug team-shared-parejas-held-out --hypothesis 'On fresh deals the new net beats the one it replaces by at least 5% of partidos over the held-out teams, and head to head.'
```

## Results

2 v 2, 500 duplicate partido pairs per opponent, seed 5000. Pool: 13 teams; held out: local-tuned-table@oracle, local-farolero-table@oracle, local-callado-table@oracle+local-farolero-table@oracle, local-tuned-table@oracle+local-sheriff-table@oracle, local-tuned-table@live, planner:samples=16,share=1.

| Bot                 | Pool  | vs team-deep-parejas | Held out | vs team-deep-parejas | Worst held out                   | Without señas | vs team-deep-parejas | Against team-deep-parejas | p95 ms |
| ------------------- | ----- | -------------------- | -------- | -------------------- | -------------------------------- | ------------- | -------------------- | ------------------------- | ------ |
| team-shared-parejas | 87.8% | +13.8% +/- 1.2       | 81.9%    | +13.4% +/- 1.6       | planner:samples=16,share=1 70.3% | 86.1%         | +14.8% +/- 1.1       | 68.8%                     | 0.017  |

40 s.

## Verdict

Verdict: keep

Hypothesis held: +13.4% +/- 1.6 over the held-out teams and 68.8% head to head. The old champion doesn't see its partners' cards, so most of the gap can come from seeing them. Promoted as the kind that shares its cards.
