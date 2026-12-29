# 0143 team-senas-parejas-3-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), the net trained with them beats the current champion by at least 3% of partidos.

## Command

```
pnpm lab team compare team-senas-parejas-3 --vs team-senas-parejas-2 --players 4 --units 1000 --rows 1 --seed 16000 --pool 'reads-falta/32/26/25/local-sheriff-table@live;reads-falta/32/26/25/local-caller-table@live;reads-falta/32/26/25/local-maniac-table@live;reads-falta/32/28/25/local-prolijo-table@live' --held-out 'reads-falta/32/26/25/local-tuned-table@socio;reads-falta/32/26/25/local-farolero-table@live;reads-falta/30/26/25/local-envidioso-table@live;reads-falta/31/28/25/local-faltero-table@live;reads-falta/32/26/25/planner:samples=4,share=0' --slug team-senas-parejas-3-readers --hypothesis 'Against readers of the falta it never met (held out), the net trained with them beats the current champion by at least 3% of partidos.'
```

## Results

2 v 2, 1,000 duplicate partido pairs per opponent, seed 16000. Pool: 4 teams; held out: reads-falta/32/26/25/local-tuned-table@socio, reads-falta/32/26/25/local-farolero-table@live, reads-falta/30/26/25/local-envidioso-table@live, reads-falta/31/28/25/local-faltero-table@live, reads-falta/32/26/25/planner:samples=4,share=0.

| Bot                  | Pool  | vs team-senas-parejas-2 | Held out | vs team-senas-parejas-2 | Worst held out                                        | Without señas | vs team-senas-parejas-2 | Against team-senas-parejas-2 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | ----------------------------------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-parejas-3 | 87.7% | +4.4% +/- 0.9           | 81.1%    | -0.3% +/- 0.8           | reads-falta/30/26/25/local-envidioso-table@live 76.8% | 83.1%         | +0.4% +/- 0.7           | 68.2%                        | 0.007  |

32 s.

## Verdict

Verdict: drop

Refuted: -0.3% +/- 0.8 against readers it never met; +4.4% against the ones it trained with.
