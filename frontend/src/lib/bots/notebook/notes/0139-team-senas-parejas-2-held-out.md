# 0139 team-senas-parejas-2-held-out

2026-12-29

## Hypothesis

On fresh deals the net of 3 million partidos beats the current champion by at least 5% of partidos over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-senas-parejas-2 --vs team-senas-parejas --players 4 --share 0 --units 1000 --seed 12000 --rows 1 --slug team-senas-parejas-2-held-out --hypothesis 'On fresh deals the net of 3 million partidos beats the current champion by at least 5% of partidos over the held-out teams, and head to head.'
```

## Results

2 v 2, 1,000 duplicate partido pairs per opponent, seed 12000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-senas-parejas | Held out | vs team-senas-parejas | Worst held out                | Without señas | vs team-senas-parejas | Against team-senas-parejas | p95 ms |
| -------------------- | ----- | --------------------- | -------- | --------------------- | ----------------------------- | ------------- | --------------------- | -------------------------- | ------ |
| team-senas-parejas-2 | 89.9% | +1.7% +/- 0.6         | 87.3%    | +3.5% +/- 0.7         | local-tuned-table@socio 79.0% | 89.3%         | +2.3% +/- 0.6         | 70.8%                      | 0.008  |

51 s.

## Verdict

Verdict: keep

Hypothesis refuted by its size, +3.5% +/- 0.7 over the held-out teams and not 5%, but 70.8% head to head. Without the search bot the held-out gain is 2.2 points on average. Promoted.
