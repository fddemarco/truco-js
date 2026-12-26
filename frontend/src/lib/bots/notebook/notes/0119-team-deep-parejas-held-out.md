# 0119 team-deep-parejas-held-out

2026-12-26

## Hypothesis

team-deep-parejas keeps at least 15% of partidos over local-sheriff@liar on teams it never trained with, and at tables without señas.

## Command

```
pnpm lab team compare team-deep-parejas --players 4 --units 300 --seed 5000 --rows 1 --slug team-deep-parejas-held-out --hypothesis 'team-deep-parejas keeps at least 15% of partidos over local-sheriff@liar on teams it never trained with, and at tables without señas.'
```

## Results

2 v 2, 300 duplicate partido pairs per opponent, seed 5000. Pool: 14 teams; held out: local-sheriff@socio, local-ahorrativo@live, local-caller@liar, local-mentiroso@liar, local-envidioso@live, local-farolero@live, local-tuned@socio, local-callado@liar+local-faltero@live, planner:samples=16,share=0.

| Bot               | Pool  | vs local-sheriff@liar | Held out | vs local-sheriff@liar | Worst held out                   | Without señas | vs local-sheriff@liar | Against local-sheriff@liar | p95 ms |
| ----------------- | ----- | --------------------- | -------- | --------------------- | -------------------------------- | ------------- | --------------------- | -------------------------- | ------ |
| team-deep-parejas | 94.9% | +32.3% +/- 1.1        | 91.0%    | +33.3% +/- 1.3        | planner:samples=16,share=0 73.3% | 94.7%         | +37.2% +/- 1.1        | 93.8%                      | 0.006  |

10 s.

## Verdict

Verdict: keep

Confirmed: +33.3% +/- 1.3 on the held-out teams and +37.2% +/- 1.1 without señas. Eight of the nine held-out teams are threshold bots, as the pool's are; the one unlike them, planner-solo at 16 samples, is the closest rival: the net wins 73.3%.
