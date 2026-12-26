# 0122 team-deep-redonda-partner

2026-12-26

## Hypothesis

One seat of team-deep-redonda with prolijo partners wins more than local-sheriff@liar in that seat, over the pool and over held-out teams.

## Command

```
pnpm lab team compare 'team-deep-redonda+local-prolijo@live+local-prolijo@live' --vs 'local-sheriff@liar+local-prolijo@live+local-prolijo@live' --players 6 --units 300 --seed 6000 --slug team-deep-redonda-partner --hypothesis 'One seat of team-deep-redonda with prolijo partners wins more than local-sheriff@liar in that seat, over the pool and over held-out teams.'
```

## Results

3 v 3, 300 duplicate partido pairs per opponent, seed 6000. Pool: 14 teams; held out: local-sheriff@socio, local-ahorrativo@live, local-caller@liar, local-mentiroso@liar, local-envidioso@live, local-farolero@live, local-tuned@socio, local-callado@liar+local-faltero@live, planner:samples=16,share=0.

| Bot                                                     | Pool  | vs local-sheriff@liar+local-prolijo@live+local-prolijo@live | Held out | vs local-sheriff@liar+local-prolijo@live+local-prolijo@live | Worst held out                   | Without señas | vs local-sheriff@liar+local-prolijo@live+local-prolijo@live | Against local-sheriff@liar+local-prolijo@live+local-prolijo@live | p95 ms |
| ------------------------------------------------------- | ----- | ----------------------------------------------------------- | -------- | ----------------------------------------------------------- | -------------------------------- | ------------- | ----------------------------------------------------------- | ---------------------------------------------------------------- | ------ |
| team-deep-redonda+local-prolijo@live+local-prolijo@live | 58.1% | +21.5% +/- 1.9                                              | 52.9%    | +18.5% +/- 1.9                                              | planner:samples=16,share=0 36.7% | 59.4%         | +24.8% +/- 2.0                                              | 73.7%                                                            | 0.006  |

11 s.

## Verdict

Verdict: keep

Confirmed: +21.5% +/- 1.9 over the pool and +18.5% +/- 1.9 on the held-out teams, with two prolijo partners.
