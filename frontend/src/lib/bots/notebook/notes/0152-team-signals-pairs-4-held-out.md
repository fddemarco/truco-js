# 0152 team-signals-pairs-4-held-out

2026-12-29

## Hypothesis

On fresh deals the new net loses nothing to the current champion over the held-out teams, whose bots pay a falta like a plain envido, and beats it head to head.

## Command

```
pnpm lab team compare team-signals-pairs-4 --vs team-signals-pairs-2 --players 4 --units 1000 --rows 1 --seed 19000 --slug team-signals-pairs-4-held-out --hypothesis 'On fresh deals the new net loses nothing to the current champion over the held-out teams, whose bots pay a falta like a plain envido, and beats it head to head.'
```

## Results

2 v 2, 1,000 duplicate match pairs per opponent, seed 19000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-signals-pairs-2 | Held out | vs team-signals-pairs-2 | Worst held out                   | Without signals | vs team-signals-pairs-2 | Against team-signals-pairs-2 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | --------------- | ----------------------- | ---------------------------- | ------ |
| team-signals-pairs-4 | 90.9% | +1.0% +/- 0.5           | 87.3%    | -0.1% +/- 0.6           | planner:samples=16,share=0 79.5% | 88.7%           | -0.4% +/- 0.5           | 64.5%                        | 0.007  |

83 s.

## Verdict

Verdict: keep

Confirmed: -0.1% +/- 0.6 over the held-out teams, 64.5% head to head. But it loses 6.6% +/- 1.9 against the search bot.
