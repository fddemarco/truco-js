# 0142 team-signals-pairs-3-held-out

2026-12-29

## Hypothesis

Trained against readers of the falta, the net with signals loses nothing to the current champion over the pool and the held-out teams, whose bots pay a falta like a plain envido.

## Command

```
pnpm lab team compare team-signals-pairs-3 --vs team-signals-pairs-2 --players 4 --units 1000 --rows 1 --seed 15000 --slug team-signals-pairs-3-held-out --hypothesis 'Trained against readers of the falta, the net with signals loses nothing to the current champion over the pool and the held-out teams, whose bots pay a falta like a plain envido.'
```

## Results

2 v 2, 1,000 duplicate match pairs per opponent, seed 15000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-signals-pairs-2 | Held out | vs team-signals-pairs-2 | Worst held out                  | Without signals | vs team-signals-pairs-2 | Against team-signals-pairs-2 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | ------------------------------- | --------------- | ----------------------- | ---------------------------- | ------ |
| team-signals-pairs-3 | 88.6% | -1.7% +/- 0.6           | 85.1%    | -2.6% +/- 0.6           | local-tuned-table@partner 80.7% | 85.7%           | -3.5% +/- 0.6           | 68.8%                        | 0.007  |

81 s.

## Verdict

Verdict: drop

Refuted: -2.6% +/- 0.6 over the held-out teams, though 68.8% head to head.
