# 0171 team-signals-pairs-5-held-out

2026-12-29

## Hypothesis

On fresh deals team-signals-pairs-5 gains over the held-out teams on the current champion (team-signals-pairs-4), without losing to the rule bots among them, and beats it head to head.

## Command

```
pnpm lab team compare team-signals-pairs-5 --vs team-signals-pairs-4 --players 4 --units 1000 --rows 1 --seed 21000 --slug team-signals-pairs-5-held-out --hypothesis 'On fresh deals team-signals-pairs-5 gains over the held-out teams on the current champion (team-signals-pairs-4), without losing to the rule bots among them, and beats it head to head.'
```

## Results

2 v 2, 1,000 duplicate match pairs per opponent, seed 21000. Pool: 14 teams; held out: local-sheriff-table@partner, local-thrifty-table@live, local-caller-table@liar, local-bluffer-table@liar, local-envido-lover-table@live, local-bluff-caller-table@live, local-tuned-table@partner, local-quiet-table@liar+local-falta-lover-table@live, planner:samples=16,share=0.

| Bot                  | Pool  | vs team-signals-pairs-4 | Held out | vs team-signals-pairs-4 | Worst held out                   | Without signals | vs team-signals-pairs-4 | Against team-signals-pairs-4 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------- | --------------- | ----------------------- | ---------------------------- | ------ |
| team-signals-pairs-5 | 92.8% | +1.4% +/- 0.4           | 90.1%    | +2.2% +/- 0.5           | planner:samples=16,share=0 84.4% | 90.9%           | +1.6% +/- 0.4           | 55.5%                        | 0.023  |

139 s.

## Verdict

Verdict: keep

Holds: +2.2% +/- 0.5 over the held-out teams, +4.7% +/- 1.8 against the search bot, 55.5% head to head.
