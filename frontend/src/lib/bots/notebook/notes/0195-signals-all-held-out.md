# 0195 signals-all-held-out

2026-12-29

## Hypothesis

The net that shows every card beats its twin at least 52% head to head and gains over other teams.

## Command

```
pnpm lab team compare signals-all --vs signals-best --players 6 --units 1000 --seed 31000 --pool 'local-sheriff-table@live;team-signals-full-table-3;team-signals-full-table-6;reads-falta/90/local-caller-table@live' --held-out 'local-tuned-table@partner;local-bluff-caller-table@live;local-sheriff-table@partner;planner:samples=16,share=0' --rows 1 --slug signals-all-held-out --hypothesis 'The net that shows every card beats its twin at least 52% head to head and gains over other teams.'
```

## Results

3 v 3, 1,000 duplicate match pairs per opponent, seed 31000. Pool: 4 teams; held out: local-tuned-table@partner, local-bluff-caller-table@live, local-sheriff-table@partner, planner:samples=16,share=0.

| Bot         | Pool  | vs signals-best | Held out | vs signals-best | Worst held out                   | Without signals | vs signals-best | Against signals-best | p95 ms |
| ----------- | ----- | --------------- | -------- | --------------- | -------------------------------- | --------------- | --------------- | -------------------- | ------ |
| signals-all | 69.5% | +0.6% +/- 0.9   | 83.8%    | -0.8% +/- 0.8   | planner:samples=16,share=0 74.0% | 76.8%           | -0.1% +/- 0.6   | 50.3%                | 0.008  |

119 s.

## Verdict

Verdict: drop

50.3% head to head, no gain over other teams.
