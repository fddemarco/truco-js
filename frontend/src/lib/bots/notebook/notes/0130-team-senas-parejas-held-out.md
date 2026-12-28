# 0130 team-senas-parejas-held-out

2026-12-28

## Hypothesis

On fresh deals the new net beats the one it replaces by at least 5% of partidos over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-senas-parejas --vs team-deep-parejas --players 4 --units 500 --seed 5000 --rows 1 --slug team-senas-parejas-held-out --hypothesis 'On fresh deals the new net beats the one it replaces by at least 5% of partidos over the held-out teams, and head to head.'
```

## Results

2 v 2, 500 duplicate partido pairs per opponent, seed 5000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                | Pool  | vs team-deep-parejas | Held out | vs team-deep-parejas | Worst held out                   | Without señas | vs team-deep-parejas | Against team-deep-parejas | p95 ms |
| ------------------ | ----- | -------------------- | -------- | -------------------- | -------------------------------- | ------------- | -------------------- | ------------------------- | ------ |
| team-senas-parejas | 88.7% | +2.8% +/- 0.8        | 84.5%    | +2.2% +/- 1.0        | planner:samples=16,share=0 70.9% | 87.1%         | +2.8% +/- 0.8        | 59.1%                     | 0.008  |

48 s.

## Verdict

Verdict: keep

Hypothesis refuted: +2.2% +/- 1.0 over the held-out teams, not 5%, with nothing gained against the search bot (+0.0% +/- 3.1) and about 4% lost against local-envidioso-table. It wins 59.1% head to head. Both bots play under the rule for decided manos. Promoted.
