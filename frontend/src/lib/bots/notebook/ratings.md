# Bot ratings

Elo from a round robin of 35 bots: 500 duplicate partido pairs per matchup (partidos to 30), seed 1, 199 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot                  | Elo  | +/- | Tier   | Partidos | Won   |
| --- | -------------------- | ---- | --- | ------ | -------- | ----- |
| 1   | rl-faltero-clutch    | 1588 | 5   | high   | 33,300   | 81.2% |
| 2   | rl-derecho-2-clutch  | 1529 | 5   | high   | 33,300   | 75.8% |
| 3   | rl-maniac2-mem       | 1519 | 5   | high   | 33,300   | 74.8% |
| 4   | pimc-cards           | 1518 | 8   | high   | 10,200   | 74.3% |
| 5   | rl-partido-nomem     | 1504 | 4   | high   | 33,300   | 73.2% |
| 6   | rl-a2c-ft            | 1495 | 4   | high   | 33,300   | 72.3% |
| 7   | odds-tuned-1         | 1449 | 4   | medium | 33,300   | 67.2% |
| 8   | odds2-pool-1         | 1440 | 4   | medium | 33,300   | 66.3% |
| 9   | smart-tuned-1        | 1434 | 4   | medium | 33,300   | 65.5% |
| 10  | rl-faltero-clutch~10 | 1431 | 4   | medium | 33,300   | 65.2% |
| 11  | threshold-tuned-1    | 1404 | 4   | medium | 33,300   | 62.1% |
| 12  | scorekeeper          | 1400 | 4   | medium | 33,300   | 61.6% |
| 13  | zorro                | 1398 | 4   | medium | 33,300   | 61.4% |
| 14  | remador              | 1391 | 4   | medium | 33,300   | 60.5% |
| 15  | mirror               | 1387 | 4   | medium | 33,300   | 60.1% |
| 16  | codicioso            | 1379 | 4   | medium | 33,300   | 59.1% |
| 17  | derecho              | 1358 | 4   | medium | 33,300   | 56.6% |
| 18  | calentador           | 1340 | 4   | medium | 33,300   | 54.4% |
| 19  | trampero             | 1294 | 4   | medium | 33,300   | 48.9% |
| 20  | sheriff              | 1291 | 4   | medium | 33,300   | 48.5% |
| 21  | rl-faltero-clutch~25 | 1276 | 4   | medium | 33,300   | 46.6% |
| 22  | mentiroso            | 1264 | 4   | medium | 33,300   | 45.2% |
| 23  | shover               | 1244 | 4   | medium | 33,300   | 42.9% |
| 24  | calculista           | 1236 | 4   | medium | 33,300   | 41.9% |
| 25  | caller               | 1234 | 4   | medium | 33,300   | 41.8% |
| 26  | ahorrativo           | 1224 | 4   | medium | 33,300   | 40.6% |
| 27  | faltero              | 1221 | 4   | medium | 33,300   | 40.2% |
| 28  | envidioso            | 1154 | 5   | low    | 33,300   | 33.0% |
| 29  | camaleon             | 1135 | 5   | low    | 33,300   | 31.1% |
| 30  | prolijo              | 1131 | 5   | low    | 33,300   | 30.6% |
| 31  | maniac               | 1128 | 5   | low    | 33,300   | 30.4% |
| 32  | rl-faltero-clutch~50 | 1124 | 5   | low    | 33,300   | 30.0% |
| 33  | random               | 1000 | 6   | low    | 33,300   | 19.7% |
| 34  | cauteloso            | 380  | 16  | low    | 33,300   | 2.3%  |
| 35  | pasivo               | 304  | 18  | low    | 33,300   | 1.5%  |

## Where Elo misses

Elo's predicted win rate is off by 7.5 points on average over the 595 matchups. The worst:

| Matchup                        | Elo predicts | Played |
| ------------------------------ | ------------ | ------ |
| rl-derecho-2-clutch vs faltero | 85%          | 12%    |
| odds2-pool-1 vs faltero        | 78%          | 14%    |
| rl-partido-nomem vs faltero    | 84%          | 23%    |
| rl-maniac2-mem vs faltero      | 85%          | 28%    |
| calculista vs envidioso        | 62%          | 14%    |
| rl-a2c-ft vs faltero           | 83%          | 39%    |
| faltero vs prolijo             | 63%          | 19%    |
| ahorrativo vs faltero          | 51%          | 86%    |
