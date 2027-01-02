# 0163 team-signals-full-table-5-held-out

2026-12-29

## Hypothesis

On fresh deals team-signals-full-table-5 gains over the held-out teams on the current champion (team-signals-full-table-3), without losing to the rule bots among them, and beats it head to head.

## Command

```
pnpm lab team compare team-signals-full-table-5 --vs team-signals-full-table-3 --players 6 --units 1000 --rows 1 --seed 21000 --slug team-signals-full-table-5-held-out --hypothesis 'On fresh deals team-signals-full-table-5 gains over the held-out teams on the current champion (team-signals-full-table-3), without losing to the rule bots among them, and beats it head to head.'
```

## Results

3 v 3, 1,000 duplicate match pairs per opponent, seed 21000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                       | Pool  | vs team-signals-full-table-3 | Held out | vs team-signals-full-table-3 | Worst held out                   | Without signals | vs team-signals-full-table-3 | Against team-signals-full-table-3 | p95 ms |
| ------------------------- | ----- | ---------------------------- | -------- | ---------------------------- | -------------------------------- | --------------- | ---------------------------- | --------------------------------- | ------ |
| team-signals-full-table-5 | 88.6% | -0.9% +/- 0.4                | 86.2%    | -0.4% +/- 0.5                | planner:samples=16,share=0 76.6% | 87.6%           | -0.4% +/- 0.5                | 55.0%                             | 0.023  |

97 s.

## Verdict

Verdict: iterate

Refuted in part: -0.4% +/- 0.5 over the held-out teams, +3.4% +/- 2.1 against the search bot, 55.0% head to head.
