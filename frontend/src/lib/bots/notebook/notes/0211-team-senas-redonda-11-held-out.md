# 0211 team-senas-redonda-11-held-out

2026-12-30

## Hypothesis

On fresh deals the net with a small dose of rivals that share their cards loses nothing over the held-out teams on the champion, team-senas-redonda-9, and beats it at least 52% head to head.

## Command

```
pnpm lab team compare team-senas-redonda-11 --vs team-senas-redonda-9 --players 6 --units 700 --seed 87000 --rows 1 --slug team-senas-redonda-11-held-out --hypothesis 'On fresh deals the net with a small dose of rivals that share their cards loses nothing over the held-out teams on the champion, team-senas-redonda-9, and beats it at least 52% head to head.'
```

## Results

3 v 3, 700 duplicate partido pairs per opponent, seed 87000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                   | Pool  | vs team-senas-redonda-9 | Held out | vs team-senas-redonda-9 | Worst held out                   | Without señas | vs team-senas-redonda-9 | Against team-senas-redonda-9 | p95 ms |
| --------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-redonda-11 | 90.4% | -0.6% +/- 0.5           | 88.0%    | -0.7% +/- 0.6           | planner:samples=16,share=0 79.2% | 89.2%         | -0.5% +/- 0.5           | 51.7%                        | 0.025  |

105 s.

## Verdict

Verdict: drop

-0.7% +/- 0.6 held out, -0.6% +/- 0.5 over the pool and 50.8% +/- 1.1 head to head: not better than the champion.
