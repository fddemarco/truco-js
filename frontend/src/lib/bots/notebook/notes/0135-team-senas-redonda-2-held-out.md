# 0135 team-senas-redonda-2-held-out

2026-12-29

## Hypothesis

On fresh deals the net of 3 million partidos beats the current champion by at least 5% of partidos over the held-out teams, and head to head.

## Command

```
pnpm lab team compare team-senas-redonda-2 --vs team-senas-redonda --players 6 --share 0 --units 1000 --seed 12000 --rows 1 --slug team-senas-redonda-2-held-out --hypothesis 'On fresh deals the net of 3 million partidos beats the current champion by at least 5% of partidos over the held-out teams, and head to head.'
```

## Results

3 v 3, 1,000 duplicate partido pairs per opponent, seed 12000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-senas-redonda | Held out | vs team-senas-redonda | Worst held out                   | Without señas | vs team-senas-redonda | Against team-senas-redonda | p95 ms |
| -------------------- | ----- | --------------------- | -------- | --------------------- | -------------------------------- | ------------- | --------------------- | -------------------------- | ------ |
| team-senas-redonda-2 | 90.4% | +2.9% +/- 0.7         | 88.6%    | +3.7% +/- 0.7         | planner:samples=16,share=0 81.8% | 89.7%         | +2.9% +/- 0.7         | 73.6%                      | 0.008  |

135 s.

## Verdict

Verdict: keep

Hypothesis refuted by its size, +3.7% +/- 0.7 over the held-out teams and not 5%, but 73.6% head to head. Without the search bot the held-out gain is 2.0 points on average, and it loses 4.9% against local-tuned-table@socio. Promoted.
