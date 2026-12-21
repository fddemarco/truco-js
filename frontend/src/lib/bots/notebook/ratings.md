# Bot ratings

Elo from a round robin of 33 bots: 500 duplicate partido pairs per matchup (partidos to 30), seed 1, 479 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot                    | Elo  | +/- | Tier   | Partidos | Won   |
| --- | ---------------------- | ---- | --- | ------ | -------- | ----- |
| 1   | rl-derecho-2-clutch    | 1597 | 5   | high   | 31,300   | 80.3% |
| 2   | rl-maniac2-mem         | 1579 | 5   | high   | 31,300   | 78.8% |
| 3   | rl-partido-nomem       | 1564 | 5   | high   | 31,300   | 77.4% |
| 4   | rl-a2c-ft              | 1551 | 5   | high   | 31,300   | 76.1% |
| 5   | pimc-cards             | 1543 | 9   | high   | 9,600    | 74.9% |
| 6   | odds2-pool-1           | 1489 | 5   | high   | 31,300   | 69.7% |
| 7   | odds-tuned-1           | 1475 | 4   | high   | 31,300   | 68.2% |
| 8   | smart-tuned-1          | 1459 | 4   | high   | 31,300   | 66.4% |
| 9   | rl-derecho-2-clutch~10 | 1442 | 4   | medium | 31,300   | 64.6% |
| 10  | threshold-tuned-1      | 1427 | 4   | medium | 31,300   | 62.8% |
| 11  | scorekeeper            | 1421 | 4   | medium | 31,300   | 62.2% |
| 12  | zorro                  | 1414 | 4   | medium | 31,300   | 61.3% |
| 13  | remador                | 1409 | 4   | medium | 31,300   | 60.7% |
| 14  | mirror                 | 1407 | 4   | medium | 31,300   | 60.5% |
| 15  | codicioso              | 1399 | 4   | medium | 31,300   | 59.6% |
| 16  | derecho                | 1377 | 4   | medium | 31,300   | 56.9% |
| 17  | calentador             | 1358 | 4   | medium | 31,300   | 54.7% |
| 18  | trampero               | 1305 | 4   | medium | 31,300   | 48.3% |
| 19  | sheriff                | 1300 | 4   | medium | 31,300   | 47.8% |
| 20  | rl-derecho-2-clutch~25 | 1298 | 4   | medium | 31,300   | 47.6% |
| 21  | mentiroso              | 1278 | 4   | medium | 31,300   | 45.2% |
| 22  | shover                 | 1254 | 4   | medium | 31,300   | 42.5% |
| 23  | calculista             | 1246 | 4   | medium | 31,300   | 41.5% |
| 24  | caller                 | 1236 | 4   | medium | 31,300   | 40.4% |
| 25  | ahorrativo             | 1230 | 4   | medium | 31,300   | 39.7% |
| 26  | envidioso              | 1162 | 5   | low    | 31,300   | 32.6% |
| 27  | maniac                 | 1155 | 5   | low    | 31,300   | 31.9% |
| 28  | camaleon               | 1155 | 5   | low    | 31,300   | 31.8% |
| 29  | rl-derecho-2-clutch~50 | 1141 | 5   | low    | 31,300   | 30.5% |
| 30  | prolijo                | 1127 | 5   | low    | 31,300   | 29.2% |
| 31  | random                 | 1000 | 6   | low    | 31,300   | 19.1% |
| 32  | cauteloso              | 402  | 16  | low    | 31,300   | 2.5%  |
| 33  | pasivo                 | 325  | 18  | low    | 31,300   | 1.5%  |

## Where Elo misses

Elo's predicted win rate is off by 6.5 points on average over the 528 matchups. The worst:

| Matchup                 | Elo predicts | Played |
| ----------------------- | ------------ | ------ |
| calculista vs envidioso | 62%          | 14%    |
| odds2-pool-1 vs maniac  | 87%          | 51%    |
| trampero vs caller      | 60%          | 25%    |
| maniac vs prolijo       | 54%          | 20%    |
| calentador vs mentiroso | 61%          | 29%    |
| calentador vs shover    | 64%          | 32%    |
| derecho vs shover       | 67%          | 35%    |
| camaleon vs prolijo     | 54%          | 23%    |
