# 0092 rl-faltero

2026-12-21

## Hypothesis

From rl-versus (note 0087), with faltero, the three hunters and remador, codicioso and zorro in the pool: the bot learns to pay the falta of whoever sings it on anything, wins at least half against faltero (the champion wins 10%), and keeps note 0087's gain over the rest.

## Command

```
pnpm lab rl --iterations 15 --eval-every 5 --workers 3 --updates 30 --batch 400 --partidos 1 --memory 1 --replay 4 --replay-share 0.5 --versus 1 --pfsp 3 --magnet 0.5 --init rl-versus --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,rl-derecho-2-clutch,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador,remador,codicioso,zorro,faltero,hunter-versus,hunter-replay,hunter-credit-half --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador,remador,codicioso,zorro,faltero,hunter-versus,hunter-replay,hunter-credit-half --gate rl-derecho-2-clutch --seed 73 --credit 0.5 --slug rl-faltero --hypothesis 'From rl-versus (note 0087), with faltero, the three hunters and remador, codicioso and zorro in the pool: the bot learns to pay the falta of whoever sings it on anything, wins at least half against faltero (the champion wins 10%), and keeps note 0087'\''s gain over the rest.'
```

## Results

Gate: rl-derecho-2-clutch; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, rl-maniac2-mem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador, remador, codicioso, zorro, faltero, hunter-versus, hunter-replay, hunter-credit-half.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 5         | 717,968       | 0.134       | 0.23    | 73.5%             | +4.7% +/- 0.4    | yes (league 1) |
| 10        | 1,429,735     | 0.179       | 0.23    | 75.9%             | +7.1% +/- 0.4    | yes (league 2) |
| 15        | 2,137,177     | 0.209       | 0.23    | 76.5%             | +7.6% +/- 0.4    | yes (league 3) |

## Verdict

Verdict: keep

+7.6% +/- 0.4 at the gate at round 15, over a pool with faltero and the hunters. With clutch it wins 83% against faltero (champion 11%), 72% against hunter-versus (champion 5%) and 73% against the champion (1,000 partidos each). The hypothesis's 'keeps note 0087's gain over the rest' is checked in note 0095.
