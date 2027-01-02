# 0058 gap-off-turn-1-4

2026-12-14

## Hypothesis

Signal limits lifted. The rulebook sets no limit on how many signals or when (14.4, Annex C); the engine now has signals_per_turn (3 by default) and signals_off_turn. The live layer is rulebook-legal: official signals at their official meanings, true, shown as soon as allowed (best card still in hand once per round, good envido while the envido is open), and read for the core's strength, lean and cover. First look (seed 70, 1,000 units): with off-turn signals live reaches about 100% of the oracle's gap in 2 v 2 and 93% in 3 v 3, against 58% without. Expected on a fresh seed: the same within a few points; without off-turn signals live stays near partner plus lean (about 55-60% / 40%), since a partner who plays after me still can't speak before my card; the clique (no off-turn hook) is unchanged by the switch. If live really reaches the oracle, the oracle (per-seat card choice on the sheriff core) is not a tight bound, and a stronger one is needed.

## Command

```
pnpm lab team gap --players 4 --units 3000 --seed 71 --off-turn 1 --layers partner,lean,live,clique --slug gap-off-turn-1-4 --hypothesis 'Signal limits lifted. The rulebook sets no limit on how many signals or when (14.4, Annex C); the engine now has signals_per_turn (3 by default) and signals_off_turn. The live layer is rulebook-legal: official signals at their official meanings, true, shown as soon as allowed (best card still in hand once per round, buen envido while the envido is open), and read for the core'\''s strength, lean and cover. First look (seed 70, 1,000 units): with off-turn signals live reaches about 100% of the oracle'\''s gap in 2 v 2 and 93% in 3 v 3, against 58% without. Expected on a fresh seed: the same within a few points; without off-turn signals live stays near partner plus lean (about 55-60% / 40%), since a partner who plays after me still can'\''t speak before my card; the clique (no off-turn hook) is unchanged by the switch. If live really reaches the oracle, the oracle (per-seat card choice on the sheriff core) is not a tight bound, and a stronger one is needed.'
```

## Results

**Coordination gap, 2 v 2, core local-sheriff: the clique oracle wins +10.6% of matches over the same core playing alone.** Each layer's gain over playing alone and its share of that gap, paired over a pool of 5 teams (local-sheriff@partner, local-sheriff@alone, local-bluffer, local-sheriff+local-tidy, partner-sheriff+local-tidy), 3,000 duplicate match pairs per opponent, seed 71.

| Layer   | Over alone     | Share of the gap |
| ------- | -------------- | ---------------- |
| oracle  | +10.6% +/- 0.5 | 100%             |
| partner | +5.7% +/- 0.3  | 54%              |
| lean    | +5.9% +/- 0.3  | 56%              |
| live    | +11.3% +/- 0.4 | 107%             |
| clique  | +6.9% +/- 0.3  | 65%              |

75 s.

## Verdict

Verdict: keep

2 v 2, off-turn signals: confirmed on a fresh seed. Live reaches 107% of the oracle's gap (+11.3 points over playing alone against +10.6), while partner, lean and the clique, which never signal off turn, don't move. Live passing the oracle means the oracle (per-seat card choice, sheriff core, silent) is not a tight bound. The rulebook allows all of this: official signals, true, at any time; no code needed.

Correction (same day, seed 72, 2,000 units): against a pool with no spies (local-sheriff@blind, local-sheriff@alone, local-bluffer), live still reaches 102% of the gap (+13.2 against +12.9), so the leak doesn't explain it.

Second correction (seed 80, 2,000 units, off-turn signals): the oracle is not an upper bound because its core is miscalibrated for team play, not because live sees more. Without lean, the oracle reaches 59% and live 85%. Giving the oracle live's coarse tally (30 when a partner has 28 or more, else my own) instead of the team's exact best tally lifts it from 59% to 88%; counting only partner cards of rank 10 or more lifts it to 67%. Sheriff's envido thresholds (sing at 27, accept at 24) were tuned for one hand; fed the team's best tally, which is usually 24-27 or more, the oracle sings and accepts envidos that the rivals' own best tally beats. More information through a rule tuned for less loses. No leak: live reads only the signals it noticed (mateHand is read by the oracle alone). A fair bound needs a core tuned on team information.
