# 0042 team-coordination-6

2026-12-14

## Hypothesis

Coordination is worth more than 3% of matches in 3v3: partner (signals its best card and good envido, reads its partners' signals, covers a partner's winning card, reads leaked rival signals) beats the same bot with all four off (partner-alone) over the team pool

## Command

```
pnpm lab team eval partner --vs partner-alone --players 6 --units 2000 --seed 41 --slug team-coordination-6 --hypothesis 'Coordination is worth more than 3% of matches in 3v3: partner (signals its best card and buen envido, reads its partners'\'' signals, covers a partner'\''s winning card, reads leaked rival signals) beats the same bot with all four off (partner-alone) over the team pool'
```

## Results

**partner vs partner-alone (3 v 3): +12.7% +/- 0.4**, matches won, paired over the pool

2,000 duplicate match pairs per opponent, seed 41.

| Opponent           | partner | partner-alone | Difference     |
| ------------------ | ------- | ------------- | -------------- |
| team-random        | 79.9%   | 75.8%         | +4.1% +/- 0.9  |
| local-tidy         | 64.5%   | 50.0%         | +14.4% +/- 1.0 |
| local-envido-lover | 39.6%   | 31.5%         | +8.1% +/- 0.9  |
| local-bluffer      | 34.4%   | 14.4%         | +20.1% +/- 1.3 |
| local-sheriff      | 17.6%   | 2.8%          | +14.9% +/- 1.0 |
| partner-alone      | 64.5%   | 50.0%         | +14.4% +/- 1.0 |
| pool               | 50.1%   | 37.4%         | +12.7% +/- 0.4 |

7 s.

## Verdict

Verdict: keep

partner beats the same bot with coordination off by 12.7% in 3v3 (fresh seed 41, +/- 0.4): coordination is worth a lot; note 0043 shows where it comes from.
