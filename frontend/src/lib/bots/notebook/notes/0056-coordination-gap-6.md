# 0056 coordination-gap-6

2026-12-14

## Hypothesis

The coordination gap. A clique oracle (every teammate sees the team's unplayed cards and tantos; the core plays on the team's best card and tanto, and a seat plays low when a partner still to play truly beats the table) against the same sheriff core playing alone, paired over a pool with mixed lineups; every seña layer is scored as its share of that gap. First look (seed 62): the oracle is worth +6.5 points over socio in 2 v 2 and +11.3 in 3 v 3. Expected: socio (cover plus señas of the best card) reaches about half the gap, mostly through cover; the clique protocol (a message every ronda, best card class and tanto, then the exact best card; reversed faces; the 3 v 3 hub relays) reaches 60-70% in 2 v 2, where partners see each other, and less in 3 v 3, where partners on one side can't; the oracle's truco and envido knowledge (oracle-beliefs) is worth more in 3 v 3 than its card play (oracle-cards), since three hands hide more; coded and trickster add nothing over socio against this pool at the reglamento's q = 0.15.

## Command

```
pnpm lab team gap --players 6 --units 3000 --seed 63 --layers socio,lean,coded,trickster,clique,clique-norelay,clique-nolean,oracle-beliefs,oracle-cards --slug coordination-gap-6 --hypothesis 'The coordination gap. A clique oracle (every teammate sees the team'\''s unplayed cards and tantos; the core plays on the team'\''s best card and tanto, and a seat plays low when a partner still to play truly beats the table) against the same sheriff core playing alone, paired over a pool with mixed lineups; every seña layer is scored as its share of that gap. First look (seed 62): the oracle is worth +6.5 points over socio in 2 v 2 and +11.3 in 3 v 3. Expected: socio (cover plus señas of the best card) reaches about half the gap, mostly through cover; the clique protocol (a message every ronda, best card class and tanto, then the exact best card; reversed faces; the 3 v 3 hub relays) reaches 60-70% in 2 v 2, where partners see each other, and less in 3 v 3, where partners on one side can'\''t; the oracle'\''s truco and envido knowledge (oracle-beliefs) is worth more in 3 v 3 than its card play (oracle-cards), since three hands hide more; coded and trickster add nothing over socio against this pool at the reglamento'\''s q = 0.15.'
```

## Results

**Coordination gap, 3 v 3, core local-sheriff: the clique oracle wins +16.0% of partidos over the same core playing alone.** Each layer's gain over playing alone and its share of that gap, paired over a pool of 5 teams (local-sheriff@socio, local-sheriff@alone, local-mentiroso, local-sheriff+local-prolijo, socio-sheriff+local-prolijo), 3,000 duplicate partido pairs per opponent, seed 63.

| Layer          | Over alone     | Share of the gap |
| -------------- | -------------- | ---------------- |
| oracle         | +16.0% +/- 0.5 | 100%             |
| socio          | +5.5% +/- 0.3  | 35%              |
| lean           | +5.9% +/- 0.3  | 37%              |
| coded          | +5.6% +/- 0.3  | 35%              |
| trickster      | +5.6% +/- 0.3  | 35%              |
| clique         | +7.0% +/- 0.3  | 44%              |
| clique-norelay | +6.9% +/- 0.3  | 43%              |
| clique-nolean  | +6.8% +/- 0.3  | 43%              |
| oracle-beliefs | +11.5% +/- 0.5 | 72%              |
| oracle-cards   | +10.7% +/- 0.4 | 67%              |

156 s.

## Verdict

Verdict: keep

3 v 3. The gap is larger (+16.0 points) and señas close less of it: socio 35%, the clique 44%. The relay adds 1 point of share (clique-norelay 43%): the hub usually plays before it has heard both partners. Unlike 2 v 2, the oracle's truco and envido knowledge is worth more (72%) than its card play (67%), as expected: three hands hide more. So the clique's coarse messages (a lower bound on the best card's class and one bit of tanto) are where 3 v 3 loses most: the next protocol should spend its bits on the team's truco strength and exact tanto, and on who will win which ronda, decided in turn order (roles: the mano opens, later players answer what they saw).
