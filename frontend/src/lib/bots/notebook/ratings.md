# Bot ratings

Elo from a round robin of 23 bots: 1,000 duplicate partido pairs per matchup (partidos to 30), seed 1, 67 s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with `pnpm lab elo`.

| #   | Bot               | Elo  | +/- | Tier   | Partidos | Won   |
| --- | ----------------- | ---- | --- | ------ | -------- | ----- |
| 1   | rl-maniac2-mem    | 1604 | 4   | high   | 42,400   | 80.5% |
| 2   | rl-partido-nomem  | 1584 | 4   | high   | 42,400   | 78.9% |
| 3   | rl-a2c-ft         | 1572 | 4   | high   | 42,400   | 77.8% |
| 4   | pimc-cards        | 1554 | 9   | high   | 8,800    | 75.3% |
| 5   | odds2-pool-1      | 1538 | 4   | high   | 42,400   | 74.6% |
| 6   | odds-tuned-1      | 1495 | 4   | high   | 42,400   | 70.3% |
| 7   | smart-tuned-1     | 1467 | 4   | high   | 42,400   | 67.4% |
| 8   | rl-maniac2-mem~10 | 1456 | 4   | high   | 42,400   | 66.2% |
| 9   | scorekeeper       | 1445 | 4   | medium | 42,400   | 65.0% |
| 10  | mirror            | 1423 | 4   | medium | 42,400   | 62.7% |
| 11  | threshold-tuned-1 | 1416 | 4   | medium | 42,400   | 61.8% |
| 12  | rl-maniac2-mem~25 | 1314 | 4   | medium | 42,400   | 50.6% |
| 13  | sheriff           | 1301 | 4   | medium | 42,400   | 49.1% |
| 14  | mentiroso         | 1264 | 4   | medium | 42,400   | 45.0% |
| 15  | caller            | 1249 | 4   | medium | 42,400   | 43.5% |
| 16  | ahorrativo        | 1206 | 4   | medium | 42,400   | 39.0% |
| 17  | maniac            | 1164 | 4   | low    | 42,400   | 34.8% |
| 18  | rl-maniac2-mem~50 | 1159 | 4   | low    | 42,400   | 34.4% |
| 19  | envidioso         | 1152 | 4   | low    | 42,400   | 33.7% |
| 20  | prolijo           | 1134 | 4   | low    | 42,400   | 32.1% |
| 21  | random            | 1000 | 5   | low    | 42,400   | 21.6% |
| 22  | cauteloso         | 413  | 12  | low    | 42,400   | 3.5%  |
| 23  | pasivo            | 336  | 13  | low    | 42,400   | 2.2%  |

## Where Elo misses

Elo's predicted win rate is off by 5.0 points on average over the 253 matchups. The worst:

| Matchup                     | Elo predicts | Played |
| --------------------------- | ------------ | ------ |
| odds2-pool-1 vs maniac      | 90%          | 54%    |
| maniac vs prolijo           | 54%          | 20%    |
| ahorrativo vs maniac        | 56%          | 84%    |
| prolijo vs random           | 68%          | 90%    |
| maniac vs random            | 72%          | 52%    |
| ahorrativo vs envidioso     | 58%          | 39%    |
| rl-partido-nomem vs maniac  | 92%          | 73%    |
| threshold-tuned-1 vs caller | 72%          | 54%    |
