# 0176 team-signals-pairs-6-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), team-signals-pairs-6 loses nothing to the current champion (team-signals-pairs-4).

## Command

```
pnpm lab team compare team-signals-pairs-6 --vs team-signals-pairs-4 --players 4 --units 1000 --rows 1 --seed 22000 --pool 'reads-falta/90/local-sheriff-table@live;reads-falta/90/local-caller-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-tidy-table@live' --held-out 'reads-falta/90/local-tuned-table@partner;reads-falta/90/local-bluff-caller-table@live;reads-falta/80/local-envido-lover-table@live;reads-falta/60/local-sheriff-table@partner;reads-falta/90/planner:samples=5,share=0' --slug team-signals-pairs-6-readers --hypothesis 'Against readers of the falta it never met (held out), team-signals-pairs-6 loses nothing to the current champion (team-signals-pairs-4).'
```

## Results

2 v 2, 1,000 duplicate match pairs per opponent, seed 22000. Pool: 4 teams; held out: reads-falta/90/local-tuned-table@partner, reads-falta/90/local-bluff-caller-table@live, reads-falta/80/local-envido-lover-table@live, reads-falta/60/local-sheriff-table@partner, reads-falta/90/planner:samples=5,share=0.

| Bot                  | Pool  | vs team-signals-pairs-4 | Held out | vs team-signals-pairs-4 | Worst held out                                 | Without signals | vs team-signals-pairs-4 | Against team-signals-pairs-4 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | ---------------------------------------------- | --------------- | ----------------------- | ---------------------------- | ------ |
| team-signals-pairs-6 | 90.8% | +1.2% +/- 0.7           | 87.9%    | +2.7% +/- 0.7           | reads-falta/90/planner:samples=5,share=0 83.9% | 89.1%           | +2.7% +/- 0.6           | 51.2%                        | 0.008  |

39 s.

## Verdict

Verdict: keep

Holds: +2.7% +/- 0.7 over the held-out readers.
