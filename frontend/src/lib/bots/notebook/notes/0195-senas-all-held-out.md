# 0195 senas-all-held-out

2026-12-29

## Hypothesis

The net that shows every card beats its twin at least 52% head to head and gains over other teams.

## Command

```
pnpm lab team compare senas-all --vs senas-best --players 6 --units 1000 --seed 31000 --pool 'local-sheriff-table@live;team-senas-redonda-3;team-senas-redonda-6;reads-falta/90/local-caller-table@live' --held-out 'local-tuned-table@socio;local-farolero-table@live;local-sheriff-table@socio;planner:samples=16,share=0' --rows 1 --slug senas-all-held-out --hypothesis 'The net that shows every card beats its twin at least 52% head to head and gains over other teams.'
```

## Results

3 v 3, 1,000 duplicate partido pairs per opponent, seed 31000. Pool: 4 teams; held out: local-tuned-table@socio, local-farolero-table@live, local-sheriff-table@socio, planner:samples=16,share=0.

| Bot       | Pool  | vs senas-best | Held out | vs senas-best | Worst held out                   | Without señas | vs senas-best | Against senas-best | p95 ms |
| --------- | ----- | ------------- | -------- | ------------- | -------------------------------- | ------------- | ------------- | ------------------ | ------ |
| senas-all | 69.5% | +0.6% +/- 0.9 | 83.8%    | -0.8% +/- 0.8 | planner:samples=16,share=0 74.0% | 76.8%         | -0.1% +/- 0.6 | 50.3%              | 0.008  |

119 s.

## Verdict

Verdict: drop

50.3% head to head, no gain over other teams.
