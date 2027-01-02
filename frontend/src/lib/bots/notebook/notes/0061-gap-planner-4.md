# 0061 gap-planner-4

2026-12-14

## Hypothesis

The coordination gap against a single planner. planner: one planner for the whole team over all of the team's cards (samples the rivals' hidden cards, plays every team move out double dummy, 64 samples); planner-solo: the same search with the partners' cards sampled like the rivals' (each seat plans alone). First look (2 v 2, seed 81, 500 units): planner +25.1 points over local-sheriff@alone, planner-solo +22.5, oracle about +11. Expected on a fresh seed with 1,000 units: the planner is the tightest bound so far (+24-26 in 2 v 2, more in 3 v 3), and most of its edge is search, not shared cards: planner minus planner-solo, the value of sharing every card under equal search, about 2-4 points in 2 v 2 and somewhat more in 3 v 3. Every signal layer on the sheriff core stays far from the planner (live with off-turn signals about 45% in 2 v 2), so the next gains are in the core's decisions, not in signals.

## Command

```
pnpm lab team gap --players 4 --units 1000 --seed 82 --off-turn 1 --bound planner --layers planner-solo,oracle,partner,live --slug gap-planner-4 --hypothesis 'The coordination gap against a single planner. planner: one planner for the whole team over all of the team'\''s cards (samples the rivals'\'' hidden cards, plays every team move out double dummy, 64 samples); planner-solo: the same search with the partners'\'' cards sampled like the rivals'\'' (each seat plans alone). First look (2 v 2, seed 81, 500 units): planner +25.1 points over local-sheriff@alone, planner-solo +22.5, oracle about +11. Expected on a fresh seed with 1,000 units: the planner is the tightest bound so far (+24-26 in 2 v 2, more in 3 v 3), and most of its edge is search, not shared cards: planner minus planner-solo, the value of sharing every card under equal search, about 2-4 points in 2 v 2 and somewhat more in 3 v 3. Every signal layer on the sheriff core stays far from the planner (live with off-turn signals about 45% in 2 v 2), so the next gains are in the core'\''s decisions, not in signals.'
```

## Results

**Coordination gap, 2 v 2, core local-sheriff: the planner wins +18.2% of matches over the same core playing alone.** Each layer's gain over playing alone and its share of that gap, paired over a pool of 5 teams (local-sheriff@partner, local-sheriff@alone, local-bluffer, local-sheriff+local-tidy, partner-sheriff+local-tidy), 1,000 duplicate match pairs per opponent, seed 82.

| Layer        | Over alone     | Share of the gap |
| ------------ | -------------- | ---------------- |
| planner      | +18.2% +/- 1.0 | 100%             |
| planner-solo | +15.3% +/- 1.0 | 84%              |
| oracle       | +10.7% +/- 0.8 | 59%              |
| partner      | -28.6% +/- 0.9 | -157%            |
| live         | +10.9% +/- 0.8 | 60%              |

296 s.

## Verdict

Verdict: keep

2 v 2. Correction first: the partner row above is the default-thresholds partner bot (a name clash in team gap, fixed in this commit); the sheriff core with the partner layer, rerun on the same seed and pool, wins +5.5 +/- 0.5 over playing alone, 30% of the gap. The joint planner is the tightest bound: +18.2 points over playing alone on this mixed pool (the first look's +25 was on an easier pool). Most of it is search: planner-solo, the same search without the partners' cards, gets +15.3 (84%), so sharing every card is worth about 3 points under equal search, as expected. Live signals with off-turn signals reach 60% and the clique oracle 59%. The next gains are in the core's decisions (search, tuned thresholds), not in signals.
