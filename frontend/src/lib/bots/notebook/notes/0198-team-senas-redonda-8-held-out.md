# 0198 team-senas-redonda-8-held-out

2026-12-30

## Hypothesis

On fresh deals the long run with the falta penalty gains at least 1% over the held-out teams on the champion, team-senas-redonda-6, and beats it at least 55% head to head.

## Command

```
pnpm lab team compare team-senas-redonda-8 --vs team-senas-redonda-6 --players 6 --units 700 --seed 71000 --rows 1 --slug team-senas-redonda-8-held-out --hypothesis 'On fresh deals the long run with the falta penalty gains at least 1% over the held-out teams on the champion, team-senas-redonda-6, and beats it at least 55% head to head.'
```

## Results

3 v 3, 700 duplicate partido pairs per opponent, seed 71000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-senas-redonda-6 | Held out | vs team-senas-redonda-6 | Worst held out                   | Without señas | vs team-senas-redonda-6 | Against team-senas-redonda-6 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-redonda-8 | 91.5% | -0.0% +/- 0.4           | 88.7%    | -0.4% +/- 0.5           | planner:samples=16,share=0 75.6% | 89.8%         | -0.4% +/- 0.5           | 53.8%                        | 0.021  |

265 s.

## Verdict

Verdict: iterate

Neither: -0.4% +/- 0.5 over the held-out teams and 53.8% head to head. Not promoted.
