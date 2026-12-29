# 0176 team-senas-parejas-6-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), team-senas-parejas-6 loses nothing to the current champion (team-senas-parejas-4).

## Command

```
pnpm lab team compare team-senas-parejas-6 --vs team-senas-parejas-4 --players 4 --units 1000 --rows 1 --seed 22000 --pool 'reads-falta/90/local-sheriff-table@live;reads-falta/90/local-caller-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-prolijo-table@live' --held-out 'reads-falta/90/local-tuned-table@socio;reads-falta/90/local-farolero-table@live;reads-falta/80/local-envidioso-table@live;reads-falta/60/local-sheriff-table@socio;reads-falta/90/planner:samples=5,share=0' --slug team-senas-parejas-6-readers --hypothesis 'Against readers of the falta it never met (held out), team-senas-parejas-6 loses nothing to the current champion (team-senas-parejas-4).'
```

## Results

2 v 2, 1,000 duplicate partido pairs per opponent, seed 22000. Pool: 4 teams; held out: reads-falta/90/local-tuned-table@socio, reads-falta/90/local-farolero-table@live, reads-falta/80/local-envidioso-table@live, reads-falta/60/local-sheriff-table@socio, reads-falta/90/planner:samples=5,share=0.

| Bot                  | Pool  | vs team-senas-parejas-4 | Held out | vs team-senas-parejas-4 | Worst held out                                 | Without señas | vs team-senas-parejas-4 | Against team-senas-parejas-4 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | ---------------------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-parejas-6 | 90.8% | +1.2% +/- 0.7           | 87.9%    | +2.7% +/- 0.7           | reads-falta/90/planner:samples=5,share=0 83.9% | 89.1%         | +2.7% +/- 0.6           | 51.2%                        | 0.008  |

39 s.

## Verdict

Verdict: keep

Holds: +2.7% +/- 0.7 over the held-out readers.
