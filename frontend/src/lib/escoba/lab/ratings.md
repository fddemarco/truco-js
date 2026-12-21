# escoba: Elo ratings

Round robin, 400 duplicate units a pair (seed 1, target 15),
75 s. Anchored on random = 1000. `pnpm games-lab escoba elo` rewrites it.

| Bot | Elo | ± | Tier | Params |
| --- | --- | --- | --- | --- |
| pimc | 1800 | ±11 | high | `{}` |
| heur-tuned-1 | 1690 | ±5 | high | `{"escoba":1.232,"card":0.192,"oro":0.19,"siete":1.73,"setenta":0.148,"risk":1.914,"keep":0.179,"last":0.504}` |
| heur-tuned-3 | 1684 | ±5 | high | `{"escoba":0.934,"card":0.152,"oro":0.331,"siete":0.837,"setenta":0.138,"risk":1.654,"keep":0.236,"last":0.279}` |
| heur-tuned-2 | 1683 | ±5 | high | `{"escoba":1.478,"card":0.182,"oro":0.336,"siete":1.601,"setenta":0.147,"risk":2.257,"keep":0.278,"last":0.42}` |
| heur | 1675 | ±5 | high | `{}` |
| dificil | 1587 | ±5 | high | `{"careful":1}` |
| normal | 1547 | ±6 | high | `{"careful":0}` |
| facil | 1008 | ±10 | low | `{}` |
| random | 1000 | ±10 | low | `{}` |

## Misfits

## Where Elo misses

Elo's predicted win rate is off by 0.8 points on average over the 36 matchups. The worst:

| Matchup | Elo predicts | Played |
| --- | --- | --- |
| pimc vs dificil | 77% | 74% |
| pimc vs normal | 81% | 78% |
| pimc vs heur-tuned-1 | 65% | 69% |
| pimc vs heur-tuned-2 | 66% | 68% |
| pimc vs heur | 67% | 69% |
| heur-tuned-1 vs heur-tuned-2 | 51% | 52% |
| heur-tuned-2 vs normal | 69% | 70% |
| pimc vs facil | 99% | 100% |

