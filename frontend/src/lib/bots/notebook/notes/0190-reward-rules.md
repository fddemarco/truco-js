# 0190 reward-rules

2026-12-29

## Hypothesis

Neither rule costs more than 1% of the partidos over other teams, against the twin without them.

## Command

```
pnpm lab team compare 'falta-gap;risk' --vs senas-best --players 6 --units 700 --seed 34000 --pool 'local-sheriff-table@live;team-senas-redonda-3;team-senas-redonda-6;reads-falta/90/local-caller-table@live' --held-out 'local-tuned-table@socio;local-farolero-table@live;local-sheriff-table@socio;reads-falta/90/local-tuned-table@socio;planner:samples=16,share=0' --rows 1 --slug reward-rules --hypothesis 'Neither rule costs more than 1% of the partidos over other teams, against the twin without them.'
```

## Results

3 v 3, 700 duplicate partido pairs per opponent, seed 34000. Pool: 4 teams; held out: local-tuned-table@socio, local-farolero-table@live, local-sheriff-table@socio, reads-falta/90/local-tuned-table@socio, planner:samples=16,share=0.

| Bot       | Pool  | vs senas-best | Held out | vs senas-best | Worst held out                   | Without señas | vs senas-best | Against senas-best | p95 ms |
| --------- | ----- | ------------- | -------- | ------------- | -------------------------------- | ------------- | ------------- | ------------------ | ------ |
| falta-gap | 67.7% | -1.8% +/- 1.1 | 87.8%    | +1.4% +/- 0.9 | planner:samples=16,share=0 76.9% | 78.7%         | -0.1% +/- 0.7 | 46.3%              | 0.008  |
| risk      | 70.0% | +0.5% +/- 1.0 | 86.3%    | -0.1% +/- 0.8 | planner:samples=16,share=0 74.0% | 79.0%         | +0.2% +/- 0.7 | 48.9%              | 0.007  |

65 s.

## Verdict

Verdict: iterate

The falta penalty: +1.4% +/- 0.9 held out, but -1.8% +/- 1.1 over a pool with strong nets. The rule against swings: -0.1% and +0.5%, nothing.
