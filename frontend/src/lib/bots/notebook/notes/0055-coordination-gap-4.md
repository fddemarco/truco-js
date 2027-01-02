# 0055 coordination-gap-4

2026-12-14

## Hypothesis

The coordination gap. A clique oracle (every teammate sees the team's unplayed cards and tallies; the core plays on the team's best card and tally, and a seat plays low when a partner still to play truly beats the table) against the same sheriff core playing alone, paired over a pool with mixed lineups; every signal layer is scored as its share of that gap. First look (seed 62): the oracle is worth +6.5 points over partner in 2 v 2 and +11.3 in 3 v 3. Expected: partner (cover plus signals of the best card) reaches about half the gap, mostly through cover; the clique protocol (a message every round, best card class and tally, then the exact best card; reversed faces; the 3 v 3 hub relays) reaches 60-70% in 2 v 2, where partners see each other, and less in 3 v 3, where partners on one side can't; the oracle's truco and envido knowledge (oracle-beliefs) is worth more in 3 v 3 than its card play (oracle-cards), since three hands hide more; coded and trickster add nothing over partner against this pool at the rulebook's q = 0.15.

## Command

```
pnpm lab team gap --players 4 --units 3000 --seed 63 --layers partner,lean,coded,trickster,clique,clique-norelay,clique-nolean,oracle-beliefs,oracle-cards --slug coordination-gap-4 --hypothesis 'The coordination gap. A clique oracle (every teammate sees the team'\''s unplayed cards and tallies; the core plays on the team'\''s best card and tally, and a seat plays low when a partner still to play truly beats the table) against the same sheriff core playing alone, paired over a pool with mixed lineups; every signal layer is scored as its share of that gap. First look (seed 62): the oracle is worth +6.5 points over partner in 2 v 2 and +11.3 in 3 v 3. Expected: partner (cover plus signals of the best card) reaches about half the gap, mostly through cover; the clique protocol (a message every round, best card class and tally, then the exact best card; reversed faces; the 3 v 3 hub relays) reaches 60-70% in 2 v 2, where partners see each other, and less in 3 v 3, where partners on one side can'\''t; the oracle'\''s truco and envido knowledge (oracle-beliefs) is worth more in 3 v 3 than its card play (oracle-cards), since three hands hide more; coded and trickster add nothing over partner against this pool at the rulebook'\''s q = 0.15.'
```

## Results

**Coordination gap, 2 v 2, core local-sheriff: the clique oracle wins +11.3% of matches over the same core playing alone.** Each layer's gain over playing alone and its share of that gap, paired over a pool of 5 teams (local-sheriff@partner, local-sheriff@alone, local-bluffer, local-sheriff+local-tidy, partner-sheriff+local-tidy), 3,000 duplicate match pairs per opponent, seed 63.

| Layer          | Over alone     | Share of the gap |
| -------------- | -------------- | ---------------- |
| oracle         | +11.3% +/- 0.5 | 100%             |
| partner        | +5.5% +/- 0.3  | 49%              |
| lean           | +5.7% +/- 0.3  | 50%              |
| coded          | +5.5% +/- 0.3  | 49%              |
| trickster      | +5.4% +/- 0.3  | 48%              |
| clique         | +7.1% +/- 0.3  | 63%              |
| clique-norelay | +7.1% +/- 0.3  | 63%              |
| clique-nolean  | +7.1% +/- 0.3  | 62%              |
| oracle-beliefs | +6.8% +/- 0.4  | 60%              |
| oracle-cards   | +9.8% +/- 0.4  | 86%              |

110 s.

## Verdict

Verdict: keep

2 v 2. The gap exists and is large: the clique oracle wins +11.3 points of matches over the same sheriff core playing alone. Partner (cover plus best-card signals) reaches 49%, as expected, and lean, coded and trickster add nothing at q = 0.15. The clique protocol reaches 63%, short of the 60-70% hoped for only at its low end. Most of what remains is card play: the oracle's card knowledge alone reaches 86%, its truco and envido knowledge 60%. The clique's lean adds nothing (clique-nolean 62%) for a structural reason: strict mode lets a player signal only on its own turn, so in round 0 the partners who play after me have not spoken yet when I choose my card. Only messages from earlier rounds can steer a card, and by then most of the hand is decided.
