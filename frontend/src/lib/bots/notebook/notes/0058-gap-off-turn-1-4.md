# 0058 gap-off-turn-1-4

2026-12-14

## Hypothesis

Seña limits lifted. The reglamento sets no limit on how many señas or when (14.4, Anexo C); the engine now has senas_per_turn (3 by default) and senas_off_turn. The live layer is reglamento-legal: official señas at their official meanings, true, shown as soon as allowed (best card still in hand once per ronda, buen envido while the envido is open), and read for the core's strength, lean and cover. First look (seed 70, 1,000 units): with off-turn señas live reaches about 100% of the oracle's gap in 2 v 2 and 93% in 3 v 3, against 58% without. Expected on a fresh seed: the same within a few points; without off-turn señas live stays near socio plus lean (about 55-60% / 40%), since a partner who plays after me still can't speak before my card; the clique (no off-turn hook) is unchanged by the switch. If live really reaches the oracle, the oracle (per-seat card choice on the sheriff core) is not a tight bound, and a stronger one is needed.

## Command

```
pnpm lab team gap --players 4 --units 3000 --seed 71 --off-turn 1 --layers socio,lean,live,clique --slug gap-off-turn-1-4 --hypothesis 'Seña limits lifted. The reglamento sets no limit on how many señas or when (14.4, Anexo C); the engine now has senas_per_turn (3 by default) and senas_off_turn. The live layer is reglamento-legal: official señas at their official meanings, true, shown as soon as allowed (best card still in hand once per ronda, buen envido while the envido is open), and read for the core'\''s strength, lean and cover. First look (seed 70, 1,000 units): with off-turn señas live reaches about 100% of the oracle'\''s gap in 2 v 2 and 93% in 3 v 3, against 58% without. Expected on a fresh seed: the same within a few points; without off-turn señas live stays near socio plus lean (about 55-60% / 40%), since a partner who plays after me still can'\''t speak before my card; the clique (no off-turn hook) is unchanged by the switch. If live really reaches the oracle, the oracle (per-seat card choice on the sheriff core) is not a tight bound, and a stronger one is needed.'
```

## Results

**Coordination gap, 2 v 2, core local-sheriff: the clique oracle wins +10.6% of partidos over the same core playing alone.** Each layer's gain over playing alone and its share of that gap, paired over a pool of 5 teams (local-sheriff@socio, local-sheriff@alone, local-mentiroso, local-sheriff+local-prolijo, socio-sheriff+local-prolijo), 3,000 duplicate partido pairs per opponent, seed 71.

| Layer  | Over alone     | Share of the gap |
| ------ | -------------- | ---------------- |
| oracle | +10.6% +/- 0.5 | 100%             |
| socio  | +5.7% +/- 0.3  | 54%              |
| lean   | +5.9% +/- 0.3  | 56%              |
| live   | +11.3% +/- 0.4 | 107%             |
| clique | +6.9% +/- 0.3  | 65%              |

75 s.

## Verdict

Verdict: keep

2 v 2, off-turn señas: confirmed on a fresh seed. Live reaches 107% of the oracle's gap (+11.3 points over playing alone against +10.6), while socio, lean and the clique, which never signal off turn, don't move. Off-turn señas are the whole difference: partners say what they hold before I choose. Live beats the oracle because its true señas also leak to rivals who spy (q = 0.15), and a rival who sees a brava folds; the oracle signals nothing. So the oracle (per-seat card choice, sheriff core, silent) is not a tight bound: a stronger bound needs a joint planner and the same intimidation. The reglamento allows all of this: official señas, true, at any time; no code needed.

Correction (same day, seed 72, 2,000 units): against a pool with no spies (local-sheriff@blind, local-sheriff@alone, local-mentiroso), live still reaches 102% of the gap (+13.2 against +12.9), so intimidation through the leak is not why it passes the oracle. More likely the oracle's own rules are not the best use of full information: it leans whenever a partner holds any card above my best, while live leans only on a shown card of rank 12 or more. Either way the oracle is a loose bound.

Second correction (seed 80, 2,000 units, off-turn señas): the oracle is not an upper bound because its core is miscalibrated for team play, not because live sees more. Without lean, the oracle reaches 59% and live 85%. Giving the oracle live's coarse tanto (30 when a partner has 28 or more, else my own) instead of the team's exact best tanto lifts it from 59% to 88%; counting only partner cards of rank 10 or more lifts it to 67%. Sheriff's envido thresholds (sing at 27, accept at 24) were tuned for one hand; fed the team's best tanto, which is usually 24-27 or more, the oracle sings and accepts envidos that the rivals' own best tanto beats. More information through a rule tuned for less loses. No leak: live reads only the señas it noticed (mateHand is read by the oracle alone). A fair bound needs a core tuned on team information.
