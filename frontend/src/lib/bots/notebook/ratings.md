# Bot ratings

Elo from a round robin of 39 bots: 500 duplicate partido pairs per matchup (partidos to 30), seed 1, 420 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot                 | Elo  | +/- | Tier   | Partidos | Won   |
| --- | ------------------- | ---- | --- | ------ | -------- | ----- |
| 1   | deep-64-gru         | 1754 | 6   | high   | 37,300   | 89.3% |
| 2   | deep-32-long        | 1754 | 6   | high   | 37,300   | 89.3% |
| 3   | deep-32-long~5      | 1647 | 5   | high   | 37,300   | 82.4% |
| 4   | rl-faltero-clutch   | 1548 | 4   | high   | 37,300   | 73.9% |
| 5   | deep-32-long~10     | 1528 | 4   | high   | 37,300   | 72.0% |
| 6   | pimc-cards          | 1510 | 8   | high   | 11,400   | 69.8% |
| 7   | rl-derecho-2-clutch | 1493 | 4   | high   | 37,300   | 68.4% |
| 8   | rl-maniac2-mem      | 1486 | 4   | high   | 37,300   | 67.7% |
| 9   | rl-partido-nomem    | 1471 | 4   | high   | 37,300   | 66.1% |
| 10  | rl-a2c-ft           | 1469 | 4   | high   | 37,300   | 65.8% |
| 11  | odds-tuned-1        | 1441 | 4   | medium | 37,300   | 62.7% |
| 12  | smart-tuned-1       | 1433 | 4   | medium | 37,300   | 61.9% |
| 13  | veleta-2            | 1424 | 4   | medium | 37,300   | 60.8% |
| 14  | odds2-pool-1        | 1415 | 4   | medium | 37,300   | 59.8% |
| 15  | threshold-tuned-1   | 1399 | 4   | medium | 37,300   | 57.9% |
| 16  | scorekeeper         | 1383 | 4   | medium | 37,300   | 56.1% |
| 17  | zorro               | 1379 | 4   | medium | 37,300   | 55.5% |
| 18  | remador             | 1376 | 4   | medium | 37,300   | 55.2% |
| 19  | deep-32-long~25     | 1375 | 4   | medium | 37,300   | 55.1% |
| 20  | mirror              | 1367 | 4   | medium | 37,300   | 54.2% |
| 21  | codicioso           | 1363 | 4   | medium | 37,300   | 53.8% |
| 22  | derecho             | 1344 | 4   | medium | 37,300   | 51.5% |
| 23  | calentador          | 1324 | 4   | medium | 37,300   | 49.2% |
| 24  | trampero            | 1287 | 4   | medium | 37,300   | 44.9% |
| 25  | sheriff             | 1278 | 4   | medium | 37,300   | 43.8% |
| 26  | mentiroso           | 1243 | 4   | medium | 37,300   | 39.9% |
| 27  | calculista          | 1238 | 4   | medium | 37,300   | 39.3% |
| 28  | shover              | 1234 | 4   | medium | 37,300   | 38.9% |
| 29  | caller              | 1217 | 4   | medium | 37,300   | 37.0% |
| 30  | faltero             | 1217 | 4   | medium | 37,300   | 37.0% |
| 31  | ahorrativo          | 1211 | 4   | medium | 37,300   | 36.4% |
| 32  | deep-32-long~50     | 1196 | 4   | low    | 37,300   | 34.8% |
| 33  | envidioso           | 1141 | 4   | low    | 37,300   | 29.3% |
| 34  | camaleon            | 1122 | 5   | low    | 37,300   | 27.5% |
| 35  | maniac              | 1116 | 5   | low    | 37,300   | 27.0% |
| 36  | prolijo             | 1115 | 5   | low    | 37,300   | 26.9% |
| 37  | random              | 1000 | 5   | low    | 37,300   | 18.0% |
| 38  | cauteloso           | 536  | 13  | low    | 37,300   | 2.7%  |
| 39  | pasivo              | 498  | 14  | low    | 37,300   | 2.1%  |

## Where Elo misses

Elo's predicted win rate is off by 7.4 points on average over the 741 matchups. The worst:

| Matchup                        | Elo predicts | Played |
| ------------------------------ | ------------ | ------ |
| rl-derecho-2-clutch vs faltero | 83%          | 11%    |
| odds2-pool-1 vs faltero        | 76%          | 14%    |
| rl-partido-nomem vs faltero    | 81%          | 23%    |
| rl-maniac2-mem vs faltero      | 83%          | 27%    |
| calculista vs envidioso        | 64%          | 14%    |
| faltero vs prolijo             | 64%          | 19%    |
| rl-a2c-ft vs faltero           | 81%          | 39%    |
| faltero vs ahorrativo          | 51%          | 14%    |
