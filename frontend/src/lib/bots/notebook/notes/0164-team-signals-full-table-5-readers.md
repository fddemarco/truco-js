# 0164 team-signals-full-table-5-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), team-signals-full-table-5 loses nothing to the current champion (team-signals-full-table-3).

## Command

```
pnpm lab team compare team-signals-full-table-5 --vs team-signals-full-table-3 --players 6 --units 1000 --rows 1 --seed 22000 --pool 'reads-falta/90/local-sheriff-table@live;reads-falta/90/local-caller-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-tidy-table@live' --held-out 'reads-falta/90/local-tuned-table@partner;reads-falta/90/local-bluff-caller-table@live;reads-falta/80/local-envido-lover-table@live;reads-falta/60/local-sheriff-table@partner;reads-falta/90/planner:samples=5,share=0' --slug team-signals-full-table-5-readers --hypothesis 'Against readers of the falta it never met (held out), team-signals-full-table-5 loses nothing to the current champion (team-signals-full-table-3).'
```

## Results

3 v 3, 1,000 duplicate match pairs per opponent, seed 22000. Pool: 4 teams; held out: reads-falta/90/local-tuned-table@partner, reads-falta/90/local-bluff-caller-table@live, reads-falta/80/local-envido-lover-table@live, reads-falta/60/local-sheriff-table@partner, reads-falta/90/planner:samples=5,share=0.

| Bot                       | Pool  | vs team-signals-full-table-3 | Held out | vs team-signals-full-table-3 | Worst held out                                 | Without signals | vs team-signals-full-table-3 | Against team-signals-full-table-3 | p95 ms |
| ------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | ---------------------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-5 | 87.8% | +0.0% +/- 0.7                | 83.8%    | -0.2% +/- 0.7                | reads-falta/90/planner:samples=5,share=0 78.8% | 86.7%           | -0.3% +/- 0.6                | 54.8%                             | 0.023  |

42 s.

## Verdict

Verdict: iterate

Holds: -0.2% +/- 0.7 over the held-out readers.
