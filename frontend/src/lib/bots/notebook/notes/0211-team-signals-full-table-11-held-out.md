# 0211 team-signals-full-table-11-held-out

2026-12-30

## Hypothesis

On fresh deals the net with a small dose of rivals that share their cards loses nothing over the held-out teams on the champion, team-signals-full-table-9, and beats it at least 52% head to head.

## Command

```
pnpm lab team compare team-signals-full-table-11 --vs team-signals-full-table-9 --players 6 --units 700 --seed 87000 --rows 1 --slug team-signals-full-table-11-held-out --hypothesis 'On fresh deals the net with a small dose of rivals that share their cards loses nothing over the held-out teams on the champion, team-signals-full-table-9, and beats it at least 52% head to head.'
```

## Results

3 v 3, 700 duplicate match pairs per opponent, seed 87000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                        | Pool  | vs team-signals-full-table-9 | Held out | vs team-signals-full-table-9 | Worst held out                   | Without signals | vs team-signals-full-table-9 | Against team-signals-full-table-9 | p95 ms |
| -------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-11 | 90.4% | -0.6% +/- 0.5                | 88.0%    | -0.7% +/- 0.6                | planner:samples=16,share=0 79.2% | 89.2%           | -0.5% +/- 0.5                | 51.7%                             | 0.025  |

105 s.

## Verdict

Verdict: drop

-0.7% +/- 0.6 held out, -0.6% +/- 0.5 over the pool and 50.8% +/- 1.1 head to head: not better than the champion.
