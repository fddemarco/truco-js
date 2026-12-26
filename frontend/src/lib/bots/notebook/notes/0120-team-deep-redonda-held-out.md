# 0120 team-deep-redonda-held-out

2026-12-26

## Hypothesis

team-deep-redonda keeps at least 15% of partidos over local-sheriff@liar on teams it never trained with, and at tables without señas.

## Command

```
pnpm lab team compare team-deep-redonda --players 6 --units 300 --seed 5000 --rows 1 --slug team-deep-redonda-held-out --hypothesis 'team-deep-redonda keeps at least 15% of partidos over local-sheriff@liar on teams it never trained with, and at tables without señas.'
```

## Results

3 v 3, 300 duplicate partido pairs per opponent, seed 5000. Pool: 14 teams; held out: local-sheriff@socio, local-ahorrativo@live, local-caller@liar, local-mentiroso@liar, local-envidioso@live, local-farolero@live, local-tuned@socio, local-callado@liar+local-faltero@live, planner:samples=16,share=0.

| Bot               | Pool  | vs local-sheriff@liar | Held out | vs local-sheriff@liar | Worst held out                   | Without señas | vs local-sheriff@liar | Against local-sheriff@liar | p95 ms |
| ----------------- | ----- | --------------------- | -------- | --------------------- | -------------------------------- | ------------- | --------------------- | -------------------------- | ------ |
| team-deep-redonda | 93.3% | +32.4% +/- 1.3        | 88.4%    | +32.5% +/- 1.5        | planner:samples=16,share=0 56.5% | 93.2%         | +37.0% +/- 1.2        | 93.5%                      | 0.006  |

14 s.

## Verdict

Verdict: keep

Confirmed: +32.5% +/- 1.5 on the held-out teams and +37.0% +/- 1.2 without señas. Against planner-solo at 16 samples, the only held-out team that isn't a threshold bot, it wins 56.5%.
