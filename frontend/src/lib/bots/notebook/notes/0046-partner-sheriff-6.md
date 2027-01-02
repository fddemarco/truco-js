# 0046 partner-sheriff-6

2026-12-14

## Hypothesis

Coordination on top of the best local bot: partner with sheriff's thresholds beats local-sheriff by more than 3% of matches in 3v3 over a pool with the stronger local bots

## Command

```
pnpm lab team eval partner-sheriff --vs local-sheriff --players 6 --units 2000 --seed 47 --pool team-random,local-tidy,local-envido-lover,local-bluffer,local-sheriff,local-caller,local-thrifty,partner --slug partner-sheriff-6 --hypothesis 'Coordination on top of the best local bot: partner with sheriff'\''s thresholds beats local-sheriff by more than 3% of matches in 3v3 over a pool with the stronger local bots'
```

## Results

**partner-sheriff vs local-sheriff (3 v 3): +3.4% +/- 0.2**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 47.

| Opponent           | partner-sheriff | local-sheriff | Difference    |
| ------------------ | --------------- | ------------- | ------------- |
| team-random        | 81.3%           | 81.0%         | +0.3% +/- 0.4 |
| local-tidy         | 97.2%           | 96.9%         | +0.3% +/- 0.2 |
| local-envido-lover | 83.4%           | 83.0%         | +0.4% +/- 0.4 |
| local-bluffer      | 78.1%           | 73.6%         | +4.6% +/- 0.8 |
| local-sheriff      | 57.3%           | 50.0%         | +7.3% +/- 0.8 |
| local-caller       | 63.5%           | 57.2%         | +6.3% +/- 0.8 |
| local-thrifty      | 62.8%           | 55.2%         | +7.6% +/- 0.9 |
| partner            | 81.5%           | 81.4%         | +0.1% +/- 0.5 |
| pool               | 75.7%           | 72.3%         | +3.4% +/- 0.2 |

10 s.

## Verdict

Verdict: keep

partner-sheriff beats local-sheriff by 3.4% +/- 0.2 over the 3 v 3 pool and wins 57.3% head to head: the team champion for full table.
