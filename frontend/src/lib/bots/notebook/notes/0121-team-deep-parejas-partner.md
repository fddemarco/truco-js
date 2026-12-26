# 0121 team-deep-parejas-partner

2026-12-26

## Hypothesis

One seat of team-deep-parejas with prolijo partners wins more than local-sheriff@liar in that seat, over the pool and over held-out teams.

## Command

```
pnpm lab team compare 'team-deep-parejas+local-prolijo@live' --vs 'local-sheriff@liar+local-prolijo@live' --players 4 --units 300 --seed 6000 --slug team-deep-parejas-partner --hypothesis 'One seat of team-deep-parejas with prolijo partners wins more than local-sheriff@liar in that seat, over the pool and over held-out teams.'
```

## Results

2 v 2, 300 duplicate partido pairs per opponent, seed 6000. Pool: 14 teams; held out: local-sheriff@socio, local-ahorrativo@live, local-caller@liar, local-mentiroso@liar, local-envidioso@live, local-farolero@live, local-tuned@socio, local-callado@liar+local-faltero@live, planner:samples=16,share=0.

| Bot                                  | Pool  | vs local-sheriff@liar+local-prolijo@live | Held out | vs local-sheriff@liar+local-prolijo@live | Worst held out                   | Without señas | vs local-sheriff@liar+local-prolijo@live | Against local-sheriff@liar+local-prolijo@live | p95 ms |
| ------------------------------------ | ----- | ---------------------------------------- | -------- | ---------------------------------------- | -------------------------------- | ------------- | ---------------------------------------- | --------------------------------------------- | ------ |
| team-deep-parejas+local-prolijo@live | 76.9% | +30.1% +/- 2.0                           | 68.8%    | +24.8% +/- 1.9                           | planner:samples=16,share=0 43.5% | 73.5%         | +30.5% +/- 1.9                           | 79.8%                                         | 0.006  |

9 s.

## Verdict

Verdict: keep

Confirmed: +30.1% +/- 2.0 over the pool and +24.8% +/- 1.9 on the held-out teams, with one prolijo partner.
