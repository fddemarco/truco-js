# 0076 rl-credit-0

2026-12-21

## Hypothesis

Same run as note 0072 (start, pool, seed, matches per update), but each decision is credited only with its own hand's change in the chance of winning the match (credit 0) instead of the match's result, a signal with about 11 times less variance: it ends at least 0.5% of matches above note 0072 at the gate.

## Command

```
pnpm lab rl --iterations 20 --eval-every 10 --workers 2 --updates 30 --batch 400 --matches 1 --memory 1 --pfsp 3 --magnet 0.5 --init rl-straight-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-match-nomem,rl-maniac2-mem,caller,sheriff,bluffer,envido-lover,tidy,maniac,scorekeeper,mirror,trapper,shover,chameleon,reckoner,straight,heater --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-match-nomem,rl-maniac2-mem,caller,sheriff,bluffer,envido-lover,tidy,maniac,scorekeeper,mirror,trapper,shover,chameleon,straight,heater --gate rl-straight-2-clutch --seed 72 --credit 0 --slug rl-credit-0 --hypothesis 'Same run as note 0072 (start, pool, seed, matches per update), but each decision is credited only with its own hand'\''s change in the chance of winning the match (credit 0) instead of the match'\''s result, a signal with about 11 times less variance: it ends at least 0.5% of matches above note 0072 at the gate.'
```

## Results

Gate: rl-straight-2-clutch; eval: 2,000 duplicate match pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-match-nomem, rl-maniac2-mem, caller, sheriff, bluffer, envido lover, tidy, maniac, scorekeeper, mirror, trapper, shover, chameleon, straight, heater.

| Iteration | Hands trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 10        | 1,435,505     | 0.217       | 0.27    | 79.4%             | +0.3% +/- 0.3    | yes (league 1) |
| 20        | 2,837,111     | 0.218       | 0.27    | 79.4%             | +0.2% +/- 0.4    | no             |

## Verdict

Verdict: drop

Refuted: +0.2% +/- 0.4 at the gate at round 20, against +0.5% +/- 0.2 for note 0072 (the match's result as reward). One run of each.

Correction, 2026-12-21: this run learned from wrong chances of the match (`matchChances` played both seats with one bot instance, whose rival memory mixed them, so it folded almost every hand: 24-28 read 4.7%, played matches give 14%). The result says nothing about the idea; it only describes the bot this run made.
