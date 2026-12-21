# chinchon: Elo ratings

Round robin, 300 duplicate units a pair (seed 1, target 100),
109 s. Anchored on random = 1000. `pnpm games-lab chinchon elo` rewrites it.

| Bot | Elo | ± | Tier | Params |
| --- | --- | --- | --- | --- |
| heur-tuned-1 | 2195 | ±6 | high | `{"outs":0.206,"late":2.994,"take":6,"feed":3.731,"hold":0,"young":22,"pair":0.951}` |
| heur-tuned-3 | 2185 | ±6 | high | `{"outs":0.214,"late":3,"take":5.263,"feed":3.77,"hold":0,"young":22,"pair":1.992}` |
| heur-tuned-2 | 2182 | ±6 | high | `{"outs":0.187,"late":1.627,"take":4.919,"feed":2.368,"hold":0,"young":11,"pair":1.337}` |
| normal | 2144 | ±6 | high | `{"level":"normal"}` |
| facil | 2138 | ±6 | high | `{"level":"facil"}` |
| dificil | 2023 | ±6 | high | `{"level":"dificil"}` |
| heur | 1938 | ±7 | high | `{}` |
| random | 1000 | ±62 | low | `{}` |

## Misfits

## Where Elo misses

Elo's predicted win rate is off by 0.7 points on average over the 28 matchups. The worst:

| Matchup | Elo predicts | Played |
| --- | --- | --- |
| facil vs dificil | 66% | 63% |
| dificil vs heur | 62% | 60% |
| heur-tuned-3 vs facil | 57% | 55% |
| heur-tuned-3 vs heur | 81% | 83% |
| heur-tuned-2 vs facil | 56% | 55% |
| normal vs facil | 51% | 52% |
| heur-tuned-2 vs normal | 55% | 57% |
| heur-tuned-1 vs normal | 57% | 56% |

