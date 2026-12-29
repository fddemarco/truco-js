# 0170 team-senas-parejas-5-falta

2026-12-29

## Hypothesis

team-senas-parejas-5 sings no more faltas out of nothing than the current champion (team-senas-parejas-4).

## Command

```
pnpm lab team falta 'team-senas-parejas-4;team-senas-parejas-5' --players 4 --units 2000 --seed 14003 --slug team-senas-parejas-5-falta --hypothesis 'team-senas-parejas-5 sings no more faltas out of nothing than the current champion (team-senas-parejas-4).'
```

## Results

2 v 2, 2,000 partidos per rival, seed 14003. Faltas a partido, all and sung out of nothing; the team's best tanto; how many were wanted, and won when wanted.

| Bot                  | Rival                                   | Won | Manos | Faltas | Out of nothing | Tanto | Wanted | Won |
| -------------------- | --------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-senas-parejas-4 | socio                                   | 95% | 18.7  | 0.73   | 0.51           | 26.1  | 37%    | 46% |
| team-senas-parejas-4 | local-sheriff-table@live                | 90% | 15.3  | 0.86   | 0.53           | 26.2  | 49%    | 53% |
| team-senas-parejas-4 | reads-falta/90/local-sheriff-table@live | 91% | 16.0  | 0.98   | 0.58           | 26.4  | 60%    | 54% |
| team-senas-parejas-5 | socio                                   | 97% | 18.2  | 0.68   | 0.54           | 26.4  | 36%    | 54% |
| team-senas-parejas-5 | local-sheriff-table@live                | 91% | 14.9  | 0.85   | 0.57           | 27.1  | 43%    | 56% |
| team-senas-parejas-5 | reads-falta/90/local-sheriff-table@live | 90% | 15.7  | 0.95   | 0.65           | 26.9  | 56%    | 52% |

17 s.

## Verdict

Verdict: drop

Refuted by little: 0.54, 0.57 and 0.65 faltas out of nothing a partido, the old champion 0.51, 0.53 and 0.58.
