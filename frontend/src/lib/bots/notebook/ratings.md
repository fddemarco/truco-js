# Bot ratings

Elo from a round robin of 38 bots: 500 duplicate partido pairs per matchup (partidos to 30), seed 1, 151 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot                 | Elo  | +/- | Tier   | Partidos | Won   |
| --- | ------------------- | ---- | --- | ------ | -------- | ----- |
| 1   | deep-32-long        | 1777 | 6   | high   | 36,300   | 90.5% |
| 2   | deep-64-gru         | 1774 | 6   | high   | 36,300   | 90.3% |
| 3   | deep-32-long~10     | 1565 | 5   | high   | 36,300   | 75.4% |
| 4   | rl-faltero-clutch   | 1555 | 4   | high   | 36,300   | 74.5% |
| 5   | pimc-cards          | 1521 | 8   | high   | 11,100   | 70.9% |
| 6   | rl-derecho-2-clutch | 1505 | 4   | high   | 36,300   | 69.5% |
| 7   | rl-maniac2-mem      | 1497 | 4   | high   | 36,300   | 68.7% |
| 8   | rl-partido-nomem    | 1482 | 4   | high   | 36,300   | 67.1% |
| 9   | rl-a2c-ft           | 1480 | 4   | high   | 36,300   | 66.9% |
| 10  | odds-tuned-1        | 1450 | 4   | high   | 36,300   | 63.6% |
| 11  | smart-tuned-1       | 1442 | 4   | medium | 36,300   | 62.7% |
| 12  | veleta-2            | 1437 | 4   | medium | 36,300   | 62.1% |
| 13  | odds2-pool-1        | 1423 | 4   | medium | 36,300   | 60.5% |
| 14  | threshold-tuned-1   | 1411 | 4   | medium | 36,300   | 59.1% |
| 15  | scorekeeper         | 1397 | 4   | medium | 36,300   | 57.5% |
| 16  | zorro               | 1392 | 4   | medium | 36,300   | 56.9% |
| 17  | remador             | 1387 | 4   | medium | 36,300   | 56.3% |
| 18  | mirror              | 1385 | 4   | medium | 36,300   | 56.0% |
| 19  | deep-32-long~25     | 1380 | 4   | medium | 36,300   | 55.4% |
| 20  | codicioso           | 1377 | 4   | medium | 36,300   | 55.2% |
| 21  | derecho             | 1347 | 4   | medium | 36,300   | 51.6% |
| 22  | calentador          | 1329 | 4   | medium | 36,300   | 49.4% |
| 23  | trampero            | 1289 | 4   | medium | 36,300   | 44.8% |
| 24  | sheriff             | 1288 | 4   | medium | 36,300   | 44.7% |
| 25  | mentiroso           | 1264 | 4   | medium | 36,300   | 41.9% |
| 26  | shover              | 1246 | 4   | medium | 36,300   | 39.9% |
| 27  | calculista          | 1244 | 4   | medium | 36,300   | 39.7% |
| 28  | caller              | 1229 | 4   | medium | 36,300   | 38.0% |
| 29  | faltero             | 1227 | 4   | medium | 36,300   | 37.8% |
| 30  | ahorrativo          | 1219 | 4   | medium | 36,300   | 36.9% |
| 31  | deep-32-long~50     | 1181 | 4   | low    | 36,300   | 33.0% |
| 32  | envidioso           | 1154 | 4   | low    | 36,300   | 30.3% |
| 33  | camaleon            | 1142 | 5   | low    | 36,300   | 29.2% |
| 34  | maniac              | 1138 | 5   | low    | 36,300   | 28.8% |
| 35  | prolijo             | 1127 | 5   | low    | 36,300   | 27.7% |
| 36  | random              | 1000 | 6   | low    | 36,300   | 18.0% |
| 37  | cauteloso           | 384  | 16  | low    | 36,300   | 2.1%  |
| 38  | pasivo              | 310  | 18  | low    | 36,300   | 1.3%  |

## Where Elo misses

Elo's predicted win rate is off by 8.0 points on average over the 703 matchups. The worst:

| Matchup                        | Elo predicts | Played |
| ------------------------------ | ------------ | ------ |
| rl-derecho-2-clutch vs faltero | 83%          | 12%    |
| odds2-pool-1 vs faltero        | 76%          | 14%    |
| rl-partido-nomem vs faltero    | 81%          | 23%    |
| rl-maniac2-mem vs faltero      | 83%          | 28%    |
| calculista vs envidioso        | 63%          | 14%    |
| faltero vs prolijo             | 64%          | 19%    |
| rl-a2c-ft vs faltero           | 81%          | 39%    |
| faltero vs ahorrativo          | 51%          | 14%    |
