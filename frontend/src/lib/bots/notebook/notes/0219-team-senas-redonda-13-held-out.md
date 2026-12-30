# 0219 team-senas-redonda-13-held-out

2026-12-30

## Hypothesis

On fresh deals, after two cycles with its exploiters, it loses no more than 0.5% over the held-out teams on the champion, team-senas-redonda-9, and no less than half of the partidos head to head.

## Command

```
pnpm lab team compare team-senas-redonda-13 --vs team-senas-redonda-9 --players 6 --units 700 --seed 96000 --rows 1 --slug team-senas-redonda-13-held-out --hypothesis 'On fresh deals, after two cycles with its exploiters, it loses no more than 0.5% over the held-out teams on the champion, team-senas-redonda-9, and no less than half of the partidos head to head.'
```

## Results

3 v 3, 700 duplicate partido pairs per opponent, seed 96000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                   | Pool  | vs team-senas-redonda-9 | Held out | vs team-senas-redonda-9 | Worst held out                   | Without señas | vs team-senas-redonda-9 | Against team-senas-redonda-9 | p95 ms |
| --------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-redonda-13 | 90.7% | -0.7% +/- 0.5           | 88.0%    | -1.0% +/- 0.6           | planner:samples=16,share=0 75.7% | 89.3%         | -1.0% +/- 0.5           | 51.5%                        | 0.024  |

212 s.

## Verdict

Verdict: iterate

51.5% head to head, but -1.0% +/- 0.6 held out and -0.7% +/- 0.5 over the pool: twice the loss allowed.
