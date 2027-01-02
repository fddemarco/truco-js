# 0153 team-signals-pairs-4-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), the new net beats the current champion by at least 2% of matches.

## Command

```
pnpm lab team compare team-signals-pairs-4 --vs team-signals-pairs-2 --players 4 --units 1000 --rows 1 --seed 20000 --pool 'reads-falta/90/local-sheriff-table@live;reads-falta/90/local-caller-table@live;reads-falta/90/local-maniac-table@live;reads-falta/90/local-tidy-table@live' --held-out 'reads-falta/90/local-tuned-table@partner;reads-falta/90/local-bluff-caller-table@live;reads-falta/80/local-envido-lover-table@live;reads-falta/60/local-sheriff-table@partner;reads-falta/90/planner:samples=4,share=0' --slug team-signals-pairs-4-readers --hypothesis 'Against readers of the falta it never met (held out), the new net beats the current champion by at least 2% of matches.'
```

## Results

2 v 2, 1,000 duplicate match pairs per opponent, seed 20000. Pool: 4 teams; held out: reads-falta/90/local-tuned-table@partner, reads-falta/90/local-bluff-caller-table@live, reads-falta/80/local-envido-lover-table@live, reads-falta/60/local-sheriff-table@partner, reads-falta/90/planner:samples=4,share=0.

| Bot                  | Pool  | vs team-signals-pairs-2 | Held out | vs team-signals-pairs-2 | Worst held out                                 | Without signals | vs team-signals-pairs-2 | Against team-signals-pairs-2 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | ---------------------------------------------- | --------------- | ----------------------- | ---------------------------- | ------ |
| team-signals-pairs-4 | 89.6% | +5.2% +/- 0.8           | 84.9%    | +2.8% +/- 0.8           | reads-falta/90/planner:samples=4,share=0 80.6% | 86.6%           | +3.0% +/- 0.7           | 65.1%                        | 0.007  |

35 s.

## Verdict

Verdict: keep

Confirmed: +2.8% +/- 0.8 against readers it never met.
