# 0202 team-shared-parejas-4-falta

2026-12-30

## Hypothesis

After a short round with the falta penalty it sings the falta out of nothing no more often than the champion, team-shared-parejas-2.

## Command

```
pnpm lab team falta 'team-shared-parejas-4;team-shared-parejas-3;team-shared-parejas-2' --players 4 --rivals 'local-sheriff-table@oracle;reads-falta/90/local-sheriff-table@oracle' --units 1500 --slug team-shared-parejas-4-falta --hypothesis 'After a short round with the falta penalty it sings the falta out of nothing no more often than the champion, team-shared-parejas-2.'
```

## Results

2 v 2, 1,500 partidos per rival, seed 1. Faltas a partido, all and sung out of nothing; the team's best tanto; how many were wanted, and won when wanted.

| Bot                   | Rival                                     | Won | Manos | Faltas | Out of nothing | Tanto | Wanted | Won |
| --------------------- | ----------------------------------------- | --- | ----- | ------ | -------------- | ----- | ------ | --- |
| team-shared-parejas-4 | local-sheriff-table@oracle                | 94% | 14.5  | 0.74   | 0.47           | 29.8  | 64%    | 83% |
| team-shared-parejas-4 | reads-falta/90/local-sheriff-table@oracle | 91% | 15.6  | 0.85   | 0.54           | 29.6  | 61%    | 79% |
| team-shared-parejas-3 | local-sheriff-table@oracle                | 90% | 15.3  | 0.63   | 0.27           | 27.4  | 74%    | 59% |
| team-shared-parejas-3 | reads-falta/90/local-sheriff-table@oracle | 90% | 15.7  | 0.63   | 0.30           | 26.8  | 85%    | 64% |
| team-shared-parejas-2 | local-sheriff-table@oracle                | 87% | 14.7  | 0.49   | 0.22           | 26.7  | 80%    | 56% |
| team-shared-parejas-2 | reads-falta/90/local-sheriff-table@oracle | 87% | 14.8  | 0.54   | 0.25           | 25.9  | 100%   | 59% |

14 s.

## Verdict

Verdict: keep

The prediction fails: it sings more of them out of nothing (0.47 and 0.54 against 0.22 and 0.25). But with 3 points more of tanto, and it wins 83% and 79% of the ones wanted, against 56% and 59%: these aren't coin flips. Counted apart against local-sheriff-table@oracle, those lost by 4 or more fall from 0.089 a partido to 0.032.
