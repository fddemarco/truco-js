# 0045 partner-sheriff-4

2026-12-14

## Hypothesis

Coordination on top of the best local bot: partner with sheriff's thresholds beats local-sheriff by more than 3% of matches in 2v2 over a pool with the stronger local bots

## Command

```
pnpm lab team eval partner-sheriff --vs local-sheriff --players 4 --units 2000 --seed 47 --pool team-random,local-tidy,local-envido-lover,local-bluffer,local-sheriff,local-caller,local-thrifty,partner --slug partner-sheriff-4 --hypothesis 'Coordination on top of the best local bot: partner with sheriff'\''s thresholds beats local-sheriff by more than 3% of matches in 2v2 over a pool with the stronger local bots'
```

## Results

**partner-sheriff vs local-sheriff (2 v 2): +3.8% +/- 0.2**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 47.

| Opponent           | partner-sheriff | local-sheriff | Difference    |
| ------------------ | --------------- | ------------- | ------------- |
| team-random        | 84.9%           | 84.9%         | +0.0% +/- 0.5 |
| local-tidy         | 92.3%           | 91.5%         | +0.8% +/- 0.3 |
| local-envido-lover | 80.3%           | 79.0%         | +1.3% +/- 0.5 |
| local-bluffer      | 76.2%           | 71.9%         | +4.3% +/- 0.8 |
| local-sheriff      | 57.6%           | 50.0%         | +7.6% +/- 0.8 |
| local-caller       | 64.6%           | 58.9%         | +5.7% +/- 0.7 |
| local-thrifty      | 63.5%           | 54.0%         | +9.5% +/- 1.0 |
| partner            | 77.5%           | 76.2%         | +1.2% +/- 0.6 |
| pool               | 74.6%           | 70.8%         | +3.8% +/- 0.2 |

8 s.

## Verdict

Verdict: keep

partner-sheriff beats local-sheriff by 3.8% +/- 0.2 over the 2 v 2 pool and wins 57.6% head to head: the team champion for pairs.
