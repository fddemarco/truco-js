# 0142 team-senas-parejas-3-held-out

2026-12-29

## Hypothesis

Trained against readers of the falta, the net with señas loses nothing to the current champion over the pool and the held-out teams, whose bots pay a falta like a plain envido.

## Command

```
pnpm lab team compare team-senas-parejas-3 --vs team-senas-parejas-2 --players 4 --units 1000 --rows 1 --seed 15000 --slug team-senas-parejas-3-held-out --hypothesis 'Trained against readers of the falta, the net with señas loses nothing to the current champion over the pool and the held-out teams, whose bots pay a falta like a plain envido.'
```

## Results

2 v 2, 1,000 duplicate partido pairs per opponent, seed 15000. Pool: 14 teams; held out: local-sheriff-table@socio, local-ahorrativo-table@live, local-caller-table@liar, local-mentiroso-table@liar, local-envidioso-table@live, local-farolero-table@live, local-tuned-table@socio, local-callado-table@liar+local-faltero-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-senas-parejas-2 | Held out | vs team-senas-parejas-2 | Worst held out                | Without señas | vs team-senas-parejas-2 | Against team-senas-parejas-2 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | ----------------------------- | ------------- | ----------------------- | ---------------------------- | ------ |
| team-senas-parejas-3 | 88.6% | -1.7% +/- 0.6           | 85.1%    | -2.6% +/- 0.6           | local-tuned-table@socio 80.7% | 85.7%         | -3.5% +/- 0.6           | 68.8%                        | 0.007  |

81 s.

## Verdict

Verdict: drop

Refuted: -2.6% +/- 0.6 over the held-out teams, though 68.8% head to head.
