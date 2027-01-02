# 0062 gap-planner-6

2026-12-14

## Hypothesis

The coordination gap against a single planner. planner: one planner for the whole team over all of the team's cards (samples the rivals' hidden cards, plays every team move out double dummy, 64 samples); planner-solo: the same search with the partners' cards sampled like the rivals' (each seat plans alone). First look (2 v 2, seed 81, 500 units): planner +25.1 points over local-sheriff@alone, planner-solo +22.5, oracle about +11. Expected on a fresh seed with 1,000 units: the planner is the tightest bound so far (+24-26 in 2 v 2, more in 3 v 3), and most of its edge is search, not shared cards: planner minus planner-solo, the value of sharing every card under equal search, about 2-4 points in 2 v 2 and somewhat more in 3 v 3. Every signal layer on the sheriff core stays far from the planner (live with off-turn signals about 45% in 2 v 2), so the next gains are in the core's decisions, not in signals.

## Command

```
pnpm lab team gap --players 6 --units 1000 --seed 82 --off-turn 1 --bound planner --layers planner-solo,oracle,partner,live --slug gap-planner-6 --hypothesis 'The coordination gap against a single planner. planner: one planner for the whole team over all of the team'\''s cards (samples the rivals'\'' hidden cards, plays every team move out double dummy, 64 samples); planner-solo: the same search with the partners'\'' cards sampled like the rivals'\'' (each seat plans alone). First look (2 v 2, seed 81, 500 units): planner +25.1 points over local-sheriff@alone, planner-solo +22.5, oracle about +11. Expected on a fresh seed with 1,000 units: the planner is the tightest bound so far (+24-26 in 2 v 2, more in 3 v 3), and most of its edge is search, not shared cards: planner minus planner-solo, the value of sharing every card under equal search, about 2-4 points in 2 v 2 and somewhat more in 3 v 3. Every signal layer on the sheriff core stays far from the planner (live with off-turn signals about 45% in 2 v 2), so the next gains are in the core'\''s decisions, not in signals.'
```

## Results

**Coordination gap, 3 v 3, core local-sheriff: the planner wins +19.4% of matches over the same core playing alone.** Each layer's gain over playing alone and its share of that gap, paired over a pool of 5 teams (local-sheriff@partner, local-sheriff@alone, local-bluffer, local-sheriff+local-tidy, partner-sheriff+local-tidy), 1,000 duplicate match pairs per opponent, seed 82.

| Layer        | Over alone     | Share of the gap |
| ------------ | -------------- | ---------------- |
| planner      | +19.4% +/- 1.0 | 100%             |
| planner-solo | +16.6% +/- 1.0 | 86%              |
| oracle       | +15.9% +/- 0.9 | 82%              |
| partner      | -34.0% +/- 1.0 | -175%            |
| live         | +14.1% +/- 0.8 | 73%              |

466 s.

## Verdict

Verdict: keep

3 v 3. Same correction: the sheriff core with the partner layer wins +5.8 +/- 0.5 (30%), not the -34.0 above (a name clash, fixed). The joint planner wins +19.4 points over playing alone; planner-solo +16.6 (86%): sharing every card is worth about 3 points under equal search, less than expected for three hands. Live signals reach 73% and the clique oracle 82% of the planner's gain. Against this bound signals close most of the information gap (live: 14.1 of the 19.4, with the planner-solo's search worth 16.6): what remains is mostly search.
