# 0174 team-senas-parejas-6-held-out

2026-12-29

## Hypothesis

On fresh deals the taught net of 32 units keeps at least half of what the wide one gained over the held-out teams on team-senas-parejas-4 (+2.2%, the same deals).

## Command

```
pnpm lab team compare team-senas-parejas-6 --vs team-senas-parejas-4 --players 4 --units 1000 --seed 21000 --rows 1 --slug team-senas-parejas-6-held-out --hypothesis 'On fresh deals the taught net of 32 units keeps at least half of what the wide one gained over the held-out teams on team-senas-parejas-4 (+2.2%, the same deals).'
```

## Results

2 v 2, 1,000 duplicate partido pairs per opponent, seed 21000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-senas-parejas-4 | Held out | vs team-senas-parejas-4 | Worst held out                   | Without señas | vs team-senas-parejas-4 | Against team-senas-parejas-4 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-parejas-6 | 93.1% | +1.7% +/- 0.4           | 89.8%    | +1.9% +/- 0.5           | planner:samples=16,share=0 83.0% | 90.8%         | +1.6% +/- 0.4           | 52.4%                        | 0.009  |

94 s.

## Verdict

Verdict: keep

Holds: +1.9% +/- 0.5, and 52.4% head to head (the wide one, 55.5%).
