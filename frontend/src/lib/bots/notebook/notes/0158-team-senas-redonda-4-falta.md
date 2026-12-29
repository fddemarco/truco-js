# 0158 team-senas-redonda-4-falta

2026-12-29

## Hypothesis

The net trained with more of the search bot (team-senas-redonda-4) sings no more faltas out of nothing than the current champion (team-senas-redonda-3).

## Command

```
pnpm lab team falta 'team-senas-redonda-3;team-senas-redonda-4' --players 6 --units 2000 --seed 14003 --slug team-senas-redonda-4-falta --hypothesis 'The net trained with more of the search bot (team-senas-redonda-4) sings no more faltas out of nothing than the current champion (team-senas-redonda-3).'
```

## Results

3 v 3, 2,000 partidos per rival, seed 14003. Faltas a partido, all and sung out of nothing; the team's best tanto; how many were wanted, and won when wanted.

| Bot                  | Rival                                   | Won | Manos | Faltas | Out of nothing | Tanto | Wanted | Won |
| -------------------- | --------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-senas-redonda-3 | socio                                   | 94% | 16.0  | 1.11   | 0.93           | 28.0  | 37%    | 53% |
| team-senas-redonda-3 | local-sheriff-table@live                | 88% | 13.4  | 1.29   | 0.97           | 28.3  | 45%    | 56% |
| team-senas-redonda-3 | reads-falta/90/local-sheriff-table@live | 88% | 15.1  | 1.60   | 1.22           | 28.1  | 47%    | 50% |
| team-senas-redonda-4 | socio                                   | 91% | 16.3  | 1.26   | 1.05           | 28.2  | 37%    | 55% |
| team-senas-redonda-4 | local-sheriff-table@live                | 85% | 13.4  | 1.28   | 1.01           | 28.5  | 47%    | 56% |
| team-senas-redonda-4 | reads-falta/90/local-sheriff-table@live | 88% | 15.4  | 1.80   | 1.39           | 28.3  | 40%    | 52% |

15 s.

## Verdict

Verdict: drop

Refuted: out of nothing it sings as many or more (1.05, 1.01 and 1.39 a partido, before 0.93, 0.97 and 1.22).
