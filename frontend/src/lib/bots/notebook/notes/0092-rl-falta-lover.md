# 0092 rl-falta-lover

2026-12-21

## Hypothesis

From rl-versus (note 0087), with falta lover, the three hunters and comeback, greedy and fox in the pool: the bot learns to pay the falta of whoever sings it on anything, wins at least half against falta lover (the champion wins 10%), and keeps note 0087's gain over the rest.

## Command

```
pnpm lab rl --iterations 15 --eval-every 5 --workers 3 --updates 30 --batch 400 --matches 1 --memory 1 --replay 4 --replay-share 0.5 --versus 1 --pfsp 3 --magnet 0.5 --init rl-versus --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-match-nomem,rl-maniac2-mem,rl-straight-2-clutch,caller,sheriff,bluffer,envido-lover,tidy,maniac,scorekeeper,mirror,trapper,shover,chameleon,straight,heater,comeback,greedy,fox,falta-lover,hunter-versus,hunter-replay,hunter-credit-half --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-match-nomem,rl-maniac2-mem,caller,sheriff,bluffer,envido-lover,tidy,maniac,scorekeeper,mirror,trapper,shover,chameleon,straight,heater,comeback,greedy,fox,falta-lover,hunter-versus,hunter-replay,hunter-credit-half --gate rl-straight-2-clutch --seed 73 --credit 0.5 --slug rl-falta-lover --hypothesis 'From rl-versus (note 0087), with falta-lover, the three hunters and comeback, greedy and fox in the pool: the bot learns to pay the falta of whoever sings it on anything, wins at least half against falta-lover (the champion wins 10%), and keeps note 0087'\''s gain over the rest.'
```

## Results

Gate: rl-straight-2-clutch; eval: 2,000 duplicate match pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-match-nomem, rl-maniac2-mem, caller, sheriff, bluffer, envido lover, tidy, maniac, scorekeeper, mirror, trapper, shover, chameleon, straight, heater, comeback, greedy, fox, falta lover, hunter-versus, hunter-replay, hunter-credit-half.

| Iteration | Hands trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 5         | 717,968       | 0.134       | 0.23    | 73.5%             | +4.7% +/- 0.4    | yes (league 1) |
| 10        | 1,429,735     | 0.179       | 0.23    | 75.9%             | +7.1% +/- 0.4    | yes (league 2) |
| 15        | 2,137,177     | 0.209       | 0.23    | 76.5%             | +7.6% +/- 0.4    | yes (league 3) |

## Verdict

Verdict: keep

+7.6% +/- 0.4 at the gate at round 15, over a pool with falta lover and the hunters. With clutch it wins 83% against falta lover (champion 11%), 72% against hunter-versus (champion 5%) and 73% against the champion (1,000 matches each). The hypothesis's 'keeps note 0087's gain over the rest' is checked in note 0095.
