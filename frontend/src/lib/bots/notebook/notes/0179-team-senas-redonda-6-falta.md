# 0179 team-senas-redonda-6-falta

2026-12-29

## Hypothesis

team-senas-redonda-6 sings no more faltas out of nothing than the current champion (team-senas-redonda-3).

## Command

```
pnpm lab team falta 'team-senas-redonda-3;team-senas-redonda-6' --players 6 --units 2000 --seed 14003 --slug team-senas-redonda-6-falta --hypothesis 'team-senas-redonda-6 sings no more faltas out of nothing than the current champion (team-senas-redonda-3).'
```

## Results

3 v 3, 2,000 partidos per rival, seed 14003. Faltas a partido, all and sung out of nothing; the team's best tanto; how many were wanted, and won when wanted.

| Bot                  | Rival                                   | Won | Manos | Faltas | Out of nothing | Tanto | Wanted | Won |
| -------------------- | --------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-senas-redonda-3 | socio                                   | 94% | 16.0  | 1.11   | 0.93           | 28.0  | 37%    | 53% |
| team-senas-redonda-3 | local-sheriff-table@live                | 88% | 13.4  | 1.29   | 0.97           | 28.3  | 45%    | 56% |
| team-senas-redonda-3 | reads-falta/90/local-sheriff-table@live | 88% | 15.1  | 1.60   | 1.22           | 28.1  | 47%    | 50% |
| team-senas-redonda-6 | socio                                   | 96% | 16.2  | 0.95   | 0.86           | 28.1  | 38%    | 58% |
| team-senas-redonda-6 | local-sheriff-table@live                | 90% | 13.6  | 1.03   | 0.84           | 28.6  | 44%    | 58% |
| team-senas-redonda-6 | reads-falta/90/local-sheriff-table@live | 90% | 14.8  | 1.32   | 1.09           | 28.2  | 44%    | 52% |

22 s.

## Verdict

Verdict: keep

Holds: 0.86, 0.84 and 1.09 a partido, the old champion 0.93, 0.97 and 1.22.
