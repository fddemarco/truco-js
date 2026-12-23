# Bot ratings

Elo from a round robin of 37 bots: 500 duplicate partido pairs per matchup (partidos to 30), seed 1, 161 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot                 | Elo  | +/- | Tier   | Partidos | Won   |
| --- | ------------------- | ---- | --- | ------ | -------- | ----- |
| 1   | deep-64-gru         | 1787 | 7   | high   | 35,300   | 90.9% |
| 2   | deep-32-long        | 1785 | 7   | high   | 35,300   | 90.8% |
| 3   | deep-32-long~10     | 1568 | 5   | high   | 35,300   | 75.8% |
| 4   | rl-faltero-clutch   | 1556 | 5   | high   | 35,300   | 74.7% |
| 5   | pimc-cards          | 1520 | 8   | high   | 10,800   | 70.9% |
| 6   | rl-derecho-2-clutch | 1508 | 4   | high   | 35,300   | 70.0% |
| 7   | rl-maniac2-mem      | 1499 | 4   | high   | 35,300   | 69.1% |
| 8   | rl-partido-nomem    | 1486 | 4   | high   | 35,300   | 67.6% |
| 9   | rl-a2c-ft           | 1482 | 4   | high   | 35,300   | 67.3% |
| 10  | odds-tuned-1        | 1450 | 4   | high   | 35,300   | 63.8% |
| 11  | smart-tuned-1       | 1442 | 4   | medium | 35,300   | 62.8% |
| 12  | odds2-pool-1        | 1425 | 4   | medium | 35,300   | 60.9% |
| 13  | threshold-tuned-1   | 1412 | 4   | medium | 35,300   | 59.5% |
| 14  | scorekeeper         | 1397 | 4   | medium | 35,300   | 57.7% |
| 15  | zorro               | 1390 | 4   | medium | 35,300   | 57.0% |
| 16  | remador             | 1386 | 4   | medium | 35,300   | 56.4% |
| 17  | mirror              | 1384 | 4   | medium | 35,300   | 56.2% |
| 18  | deep-32-long~25     | 1381 | 4   | medium | 35,300   | 55.8% |
| 19  | codicioso           | 1376 | 4   | medium | 35,300   | 55.3% |
| 20  | derecho             | 1350 | 4   | medium | 35,300   | 52.2% |
| 21  | calentador          | 1327 | 4   | medium | 35,300   | 49.6% |
| 22  | sheriff             | 1288 | 4   | medium | 35,300   | 45.0% |
| 23  | trampero            | 1287 | 4   | medium | 35,300   | 44.9% |
| 24  | mentiroso           | 1265 | 4   | medium | 35,300   | 42.4% |
| 25  | calculista          | 1249 | 4   | medium | 35,300   | 40.6% |
| 26  | shover              | 1248 | 4   | medium | 35,300   | 40.5% |
| 27  | faltero             | 1227 | 4   | medium | 35,300   | 38.2% |
| 28  | caller              | 1227 | 4   | medium | 35,300   | 38.2% |
| 29  | ahorrativo          | 1222 | 4   | medium | 35,300   | 37.6% |
| 30  | deep-32-long~50     | 1181 | 4   | low    | 35,300   | 33.3% |
| 31  | envidioso           | 1155 | 5   | low    | 35,300   | 30.8% |
| 32  | camaleon            | 1143 | 5   | low    | 35,300   | 29.5% |
| 33  | maniac              | 1138 | 5   | low    | 35,300   | 29.1% |
| 34  | prolijo             | 1129 | 5   | low    | 35,300   | 28.3% |
| 35  | random              | 1000 | 6   | low    | 35,300   | 18.2% |
| 36  | cauteloso           | 386  | 16  | low    | 35,300   | 2.2%  |
| 37  | pasivo              | 311  | 18  | low    | 35,300   | 1.4%  |

## Where Elo misses

Elo's predicted win rate is off by 8.1 points on average over the 666 matchups. The worst:

| Matchup                        | Elo predicts | Played |
| ------------------------------ | ------------ | ------ |
| rl-derecho-2-clutch vs faltero | 83%          | 12%    |
| odds2-pool-1 vs faltero        | 76%          | 14%    |
| rl-partido-nomem vs faltero    | 82%          | 23%    |
| rl-maniac2-mem vs faltero      | 83%          | 28%    |
| calculista vs envidioso        | 63%          | 14%    |
| faltero vs prolijo             | 64%          | 19%    |
| rl-a2c-ft vs faltero           | 81%          | 39%    |
| faltero vs ahorrativo          | 51%          | 14%    |
