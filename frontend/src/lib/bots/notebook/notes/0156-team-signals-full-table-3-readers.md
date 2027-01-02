# 0156 team-signals-full-table-3-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), the new net beats the current champion by at least 2% of matches.

## Command

```
pnpm lab team compare team-signals-full-table-3 --vs team-signals-full-table-2 --players 6 --units 1000 --rows 1 --seed 20000 --pool 'reads-falta/90/local-sheriff-table@live;reads-falta/90/local-caller-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-tidy-table@live' --held-out 'reads-falta/90/local-tuned-table@partner;reads-falta/90/local-bluff-caller-table@live;reads-falta/80/local-envido-lover-table@live;reads-falta/60/local-sheriff-table@partner;reads-falta/90/planner:samples=4,share=0' --slug team-signals-full-table-3-readers --hypothesis 'Against readers of the falta it never met (held out), the new net beats the current champion by at least 2% of matches.'
```

## Results

3 v 3, 1,000 duplicate match pairs per opponent, seed 20000. Pool: 4 teams; held out: reads-falta/90/local-tuned-table@partner, reads-falta/90/local-bluff-caller-table@live, reads-falta/80/local-envido-lover-table@live, reads-falta/60/local-sheriff-table@partner, reads-falta/90/planner:samples=4,share=0.

| Bot                       | Pool  | vs team-signals-full-table-2 | Held out | vs team-signals-full-table-2 | Worst held out                                 | Without signals | vs team-signals-full-table-2 | Against team-signals-full-table-2 | p95 ms |
| ------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | ---------------------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-3 | 88.8% | +4.4% +/- 0.9                | 85.2%    | +3.7% +/- 0.8                | reads-falta/90/planner:samples=4,share=0 77.8% | 87.8%           | +4.0% +/- 0.7                | 59.8%                             | 0.007  |

26 s.

## Verdict

Verdict: keep

Confirmed: +3.7% +/- 0.8 against readers it never met.
