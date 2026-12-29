# 0156 team-senas-redonda-3-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), the new net beats the current champion by at least 2% of partidos.

## Command

```
pnpm lab team compare team-senas-redonda-3 --vs team-senas-redonda-2 --players 6 --units 1000 --rows 1 --seed 20000 --pool 'reads-falta/90/local-sheriff-table@live;reads-falta/90/local-caller-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-prolijo-table@live' --held-out 'reads-falta/90/local-tuned-table@socio;reads-falta/90/local-farolero-table@live;reads-falta/80/local-envidioso-table@live;reads-falta/60/local-sheriff-table@socio;reads-falta/90/planner:samples=4,share=0' --slug team-senas-redonda-3-readers --hypothesis 'Against readers of the falta it never met (held out), the new net beats the current champion by at least 2% of partidos.'
```

## Results

3 v 3, 1,000 duplicate partido pairs per opponent, seed 20000. Pool: 4 teams; held out: reads-falta/90/local-tuned-table@socio, reads-falta/90/local-farolero-table@live, reads-falta/80/local-envidioso-table@live, reads-falta/60/local-sheriff-table@socio, reads-falta/90/planner:samples=4,share=0.

| Bot                  | Pool  | vs team-senas-redonda-2 | Held out | vs team-senas-redonda-2 | Worst held out                                 | Without señas | vs team-senas-redonda-2 | Against team-senas-redonda-2 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | ---------------------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-redonda-3 | 88.8% | +4.4% +/- 0.9           | 85.2%    | +3.7% +/- 0.8           | reads-falta/90/planner:samples=4,share=0 77.8% | 87.8%         | +4.0% +/- 0.7           | 59.8%                        | 0.007  |

26 s.

## Verdict

Verdict: keep

Confirmed: +3.7% +/- 0.8 against readers it never met.
