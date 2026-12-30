# 0208 team-senas-redonda-10-held-out

2026-12-30

## Hypothesis

On fresh deals the net trained against those that share their cards beats the champion, team-senas-redonda-9, at least 53% head to head, and loses no more than 1% over the held-out teams.

## Command

```
pnpm lab team compare team-senas-redonda-10 --vs team-senas-redonda-9 --players 6 --units 700 --seed 83000 --rows 1 --slug team-senas-redonda-10-held-out --hypothesis 'On fresh deals the net trained against those that share their cards beats the champion, team-senas-redonda-9, at least 53% head to head, and loses no more than 1% over the held-out teams.'
```

## Results

3 v 3, 700 duplicate partido pairs per opponent, seed 83000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                   | Pool  | vs team-senas-redonda-9 | Held out | vs team-senas-redonda-9 | Worst held out                   | Without señas | vs team-senas-redonda-9 | Against team-senas-redonda-9 | p95 ms |
| --------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-redonda-10 | 87.5% | -3.5% +/- 0.6           | 86.0%    | -2.3% +/- 0.7           | planner:samples=16,share=0 77.1% | 87.0%         | -2.4% +/- 0.6           | 52.4%                        | 0.024  |

100 s.

## Verdict

Verdict: drop

52.4% head to head, and -2.3% +/- 0.7 over the held-out teams: more than the 1% allowed.
