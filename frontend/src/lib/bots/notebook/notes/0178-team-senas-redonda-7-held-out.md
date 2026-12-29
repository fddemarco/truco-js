# 0178 team-senas-redonda-7-held-out

2026-12-29

## Hypothesis

On fresh deals the wide team-senas-redonda-6 and the net of 32 units it taught (team-senas-redonda-7) gain over the held-out teams on team-senas-redonda-3, and beat it head to head.

## Command

```
pnpm lab team compare 'team-senas-redonda-6;team-senas-redonda-7' --vs team-senas-redonda-3 --players 6 --units 1000 --seed 21000 --rows 1 --slug team-senas-redonda-7-held-out --hypothesis 'On fresh deals the wide team-senas-redonda-6 and the net of 32 units it taught (team-senas-redonda-7) gain over the held-out teams on team-senas-redonda-3, and beat it head to head.'
```

## Results

3 v 3, 1,000 duplicate partido pairs per opponent, seed 21000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-senas-redonda-3 | Held out | vs team-senas-redonda-3 | Worst held out                   | Without señas | vs team-senas-redonda-3 | Against team-senas-redonda-3 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-redonda-6 | 91.2% | +1.8% +/- 0.4           | 88.5%    | +1.9% +/- 0.5           | planner:samples=16,share=0 77.5% | 90.0%         | +2.0% +/- 0.5           | 56.5%                        | 0.021  |
| team-senas-redonda-7 | 91.2% | +1.7% +/- 0.4           | 88.4%    | +1.8% +/- 0.5           | planner:samples=16,share=0 75.0% | 89.9%         | +1.8% +/- 0.5           | 52.8%                        | 0.008  |

169 s.

## Verdict

Verdict: keep

Holds: the wide one +1.9% +/- 0.5 and 56.5% head to head, the taught one +1.8% +/- 0.5 and 52.8%.
