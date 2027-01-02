# 0206 team-signals-full-table-9-held-out

2026-12-30

## Hypothesis

On fresh deals it gains at least 1% over the held-out teams on the champion, team-signals-full-table-6, and beats it at least 55% head to head.

## Command

```
pnpm lab team compare team-signals-full-table-9 --vs team-signals-full-table-6 --players 6 --units 700 --seed 78000 --rows 1 --slug team-signals-full-table-9-held-out --hypothesis 'On fresh deals it gains at least 1% over the held-out teams on the champion, team-signals-full-table-6, and beats it at least 55% head to head.'
```

## Results

3 v 3, 700 duplicate match pairs per opponent, seed 78000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                       | Pool  | vs team-signals-full-table-6 | Held out | vs team-signals-full-table-6 | Worst held out                   | Without signals | vs team-signals-full-table-6 | Against team-signals-full-table-6 | p95 ms |
| ------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-9 | 91.4% | -0.4% +/- 0.4                | 88.6%    | -0.1% +/- 0.6                | planner:samples=16,share=0 77.3% | 90.1%           | -0.1% +/- 0.4                | 53.9%                             | 0.020  |

87 s.

## Verdict

Verdict: iterate

Neither: -0.1% +/- 0.6 held out and 53.9% head to head. +2.6% +/- 2.6 against the search bot. Promoted all the same, by Franco's choice: no weaker, and fewer coin flips.
