# 0128 team-senas-redonda-held-out

2026-12-28

## Hypothesis

On fresh deals the new net beats the one it replaces by at least 5% of partidos over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-senas-redonda --vs team-deep-redonda --players 6 --units 500 --seed 5000 --rows 1 --slug team-senas-redonda-held-out --hypothesis 'On fresh deals the new net beats the one it replaces by at least 5% of partidos over the held-out teams, and head to head.'
```

## Results

3 v 3, 500 duplicate partido pairs per opponent, seed 5000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                | Pool  | vs team-deep-redonda | Held out | vs team-deep-redonda | Worst held out                   | Without señas | vs team-deep-redonda | Against team-deep-redonda | p95 ms |
| ------------------ | ----- | -------------------- | -------- | -------------------- | -------------------------------- | ------------- | -------------------- | ------------------------- | ------ |
| team-senas-redonda | 86.5% | +2.7% +/- 0.9        | 84.3%    | +3.5% +/- 1.0        | planner:samples=16,share=0 64.6% | 85.4%         | +2.5% +/- 0.9        | 58.2%                     | 0.008  |

66 s.

## Verdict

Verdict: keep

Hypothesis refuted: +3.5% +/- 1.0 over the held-out teams, not 5%. It is still ahead on both averages and wins 58.2% head to head. Both bots play under the rule for decided manos, which mends part of what the old champion did wrong. Promoted.
