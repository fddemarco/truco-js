# 0153 team-senas-parejas-4-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), the new net beats the current champion by at least 2% of partidos.

## Command

```
pnpm lab team compare team-senas-parejas-4 --vs team-senas-parejas-2 --players 4 --units 1000 --rows 1 --seed 20000 --pool 'reads-falta/90/local-sheriff-table@live;reads-falta/90/local-caller-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-prolijo-table@live' --held-out 'reads-falta/90/local-tuned-table@socio;reads-falta/90/local-farolero-table@live;reads-falta/80/local-envidioso-table@live;reads-falta/60/local-sheriff-table@socio;reads-falta/90/planner:samples=4,share=0' --slug team-senas-parejas-4-readers --hypothesis 'Against readers of the falta it never met (held out), the new net beats the current champion by at least 2% of partidos.'
```

## Results

2 v 2, 1,000 duplicate partido pairs per opponent, seed 20000. Pool: 4 teams; held out: reads-falta/90/local-tuned-table@socio, reads-falta/90/local-farolero-table@live, reads-falta/80/local-envidioso-table@live, reads-falta/60/local-sheriff-table@socio, reads-falta/90/planner:samples=4,share=0.

| Bot                  | Pool  | vs team-senas-parejas-2 | Held out | vs team-senas-parejas-2 | Worst held out                                 | Without señas | vs team-senas-parejas-2 | Against team-senas-parejas-2 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | ---------------------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-parejas-4 | 89.6% | +5.2% +/- 0.8           | 84.9%    | +2.8% +/- 0.8           | reads-falta/90/planner:samples=4,share=0 80.6% | 86.6%         | +3.0% +/- 0.7           | 65.1%                        | 0.007  |

35 s.

## Verdict

Verdict: keep

Confirmed: +2.8% +/- 0.8 against readers it never met.
