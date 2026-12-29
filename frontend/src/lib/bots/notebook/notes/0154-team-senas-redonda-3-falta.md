# 0154 team-senas-redonda-3-falta

2026-12-29

## Hypothesis

The new net sings the falta envido out of nothing at most half as often as the current champion (team-senas-redonda-2).

## Command

```
pnpm lab team falta 'team-senas-redonda;team-senas-redonda-2;team-senas-redonda-3' --players 6 --units 2000 --seed 14002 --slug team-senas-redonda-3-falta --hypothesis 'The new net sings the falta envido out of nothing at most half as often as the current champion (team-senas-redonda-2).'
```

## Results

3 v 3, 2,000 partidos per rival, seed 14002. Faltas a partido, all and sung out of nothing; the team's best tanto; how many were wanted, and won when wanted.

| Bot                  | Rival                                   | Won | Manos | Faltas | Out of nothing | Tanto | Wanted | Won |
| -------------------- | --------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-senas-redonda   | socio                                   | 92% | 17.3  | 0.00   | 0.00           | 26.0  | 50%    | 0%  |
| team-senas-redonda   | local-sheriff-table@live                | 84% | 14.0  | 0.29   | 0.00           | 28.2  | 53%    | 27% |
| team-senas-redonda   | reads-falta/90/local-sheriff-table@live | 85% | 14.1  | 0.29   | 0.00           | 28.3  | 52%    | 26% |
| team-senas-redonda-2 | socio                                   | 92% | 15.5  | 1.50   | 1.26           | 29.5  | 38%    | 69% |
| team-senas-redonda-2 | local-sheriff-table@live                | 89% | 13.0  | 1.50   | 1.18           | 29.5  | 45%    | 68% |
| team-senas-redonda-2 | reads-falta/90/local-sheriff-table@live | 84% | 15.4  | 2.06   | 1.61           | 29.1  | 40%    | 52% |
| team-senas-redonda-3 | socio                                   | 95% | 16.0  | 1.06   | 0.87           | 28.3  | 39%    | 55% |
| team-senas-redonda-3 | local-sheriff-table@live                | 87% | 13.5  | 1.29   | 0.95           | 28.4  | 46%    | 54% |
| team-senas-redonda-3 | reads-falta/90/local-sheriff-table@live | 88% | 14.8  | 1.54   | 1.14           | 28.1  | 50%    | 51% |

19 s.

## Verdict

Verdict: keep

Refuted: 0.87, 0.95 and 1.14 faltas out of nothing a partido, from 1.26, 1.18 and 1.61: a fifth to a third fewer, not half.
