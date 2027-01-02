# 0060 gap-off-turn-1-6

2026-12-14

## Hypothesis

Signal limits lifted. The rulebook sets no limit on how many signals or when (14.4, Annex C); the engine now has signals_per_turn (3 by default) and signals_off_turn. The live layer is rulebook-legal: official signals at their official meanings, true, shown as soon as allowed (best card still in hand once per round, good envido while the envido is open), and read for the core's strength, lean and cover. First look (seed 70, 1,000 units): with off-turn signals live reaches about 100% of the oracle's gap in 2 v 2 and 93% in 3 v 3, against 58% without. Expected on a fresh seed: the same within a few points; without off-turn signals live stays near partner plus lean (about 55-60% / 40%), since a partner who plays after me still can't speak before my card; the clique (no off-turn hook) is unchanged by the switch. If live really reaches the oracle, the oracle (per-seat card choice on the sheriff core) is not a tight bound, and a stronger one is needed.

## Command

```
pnpm lab team gap --players 6 --units 3000 --seed 71 --off-turn 1 --layers partner,lean,live,clique --slug gap-off-turn-1-6 --hypothesis 'Signal limits lifted. The rulebook sets no limit on how many signals or when (14.4, Annex C); the engine now has signals_per_turn (3 by default) and signals_off_turn. The live layer is rulebook-legal: official signals at their official meanings, true, shown as soon as allowed (best card still in hand once per round, buen envido while the envido is open), and read for the core'\''s strength, lean and cover. First look (seed 70, 1,000 units): with off-turn signals live reaches about 100% of the oracle'\''s gap in 2 v 2 and 93% in 3 v 3, against 58% without. Expected on a fresh seed: the same within a few points; without off-turn signals live stays near partner plus lean (about 55-60% / 40%), since a partner who plays after me still can'\''t speak before my card; the clique (no off-turn hook) is unchanged by the switch. If live really reaches the oracle, the oracle (per-seat card choice on the sheriff core) is not a tight bound, and a stronger one is needed.'
```

## Results

**Coordination gap, 3 v 3, core local-sheriff: the clique oracle wins +15.7% of matches over the same core playing alone.** Each layer's gain over playing alone and its share of that gap, paired over a pool of 5 teams (local-sheriff@partner, local-sheriff@alone, local-bluffer, local-sheriff+local-tidy, partner-sheriff+local-tidy), 3,000 duplicate match pairs per opponent, seed 71.

| Layer   | Over alone     | Share of the gap |
| ------- | -------------- | ---------------- |
| oracle  | +15.7% +/- 0.5 | 100%             |
| partner | +5.6% +/- 0.3  | 36%              |
| lean    | +6.0% +/- 0.3  | 38%              |
| live    | +13.8% +/- 0.5 | 88%              |
| clique  | +6.9% +/- 0.3  | 44%              |

109 s.

## Verdict

Verdict: keep

3 v 3, off-turn signals: live reaches 88% of the gap (+13.8 points over playing alone against +15.7), from 43% without them, using only official signals at their official meanings. The 12% left is what one top card signal per round can't say: the second and third cards, exact tallies below good envido, and partners on the same side who see each other's signals only through the leak-free path across the table.
