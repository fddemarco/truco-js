# 0160 team-senas-redonda-4-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), the new net loses nothing to the current champion (team-senas-redonda-3).

## Command

```
pnpm lab team compare team-senas-redonda-4 --vs team-senas-redonda-3 --players 6 --units 1000 --rows 1 --seed 22000 --pool 'reads-falta/90/local-sheriff-table@live;reads-falta/90/local-caller-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-prolijo-table@live' --held-out 'reads-falta/90/local-tuned-table@socio;reads-falta/90/local-farolero-table@live;reads-falta/80/local-envidioso-table@live;reads-falta/60/local-sheriff-table@socio;reads-falta/90/planner:samples=5,share=0' --slug team-senas-redonda-4-readers --hypothesis 'Against readers of the falta it never met (held out), the new net loses nothing to the current champion (team-senas-redonda-3).'
```

## Results

3 v 3, 1,000 duplicate partido pairs per opponent, seed 22000. Pool: 4 teams; held out: reads-falta/90/local-tuned-table@socio, reads-falta/90/local-farolero-table@live, reads-falta/80/local-envidioso-table@live, reads-falta/60/local-sheriff-table@socio, reads-falta/90/planner:samples=5,share=0.

| Bot                  | Pool  | vs team-senas-redonda-3 | Held out | vs team-senas-redonda-3 | Worst held out                                  | Without señas | vs team-senas-redonda-3 | Against team-senas-redonda-3 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | ----------------------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-redonda-4 | 88.4% | +0.6% +/- 0.7           | 83.8%    | -0.2% +/- 0.7           | reads-falta/80/local-envidioso-table@live 80.7% | 86.6%         | -0.4% +/- 0.6           | 56.2%                        | 0.010  |

30 s.

## Verdict

Verdict: drop

Holds: -0.2% +/- 0.7 over the held-out readers, +3.6% +/- 2.0 against the search bot that reads.
