# 0077 rl-credit-half

2026-12-21

## Hypothesis

Same run as note 0072, with credit 0.5: a decision gets its own mano's change in the chance of winning the partido plus half of the next mano's, a quarter of the one after and so on, so it can still learn setups that pay later (the warming trap). It ends at least 0.5% above note 0072 at the gate, and at or above credit 0.

## Command

```
pnpm lab rl --iterations 20 --eval-every 10 --workers 2 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 3 --magnet 0.5 --init rl-derecho-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho,calentador --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador --gate rl-derecho-2-clutch --seed 72 --credit 0.5 --slug rl-credit-half --hypothesis 'Same run as note 0072, with credit 0.5: a decision gets its own mano'\''s change in the chance of winning the partido plus half of the next mano'\''s, a quarter of the one after and so on, so it can still learn setups that pay later (the warming trap). It ends at least 0.5% above note 0072 at the gate, and at or above credit 0.'
```

## Results

Gate: rl-derecho-2-clutch; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, rl-maniac2-mem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 10        | 1,430,878     | 0.213       | 0.28    | 79.5%             | +0.4% +/- 0.3    | yes (league 1) |
| 20        | 2,862,743     | 0.211       | 0.28    | 80.0%             | +0.9% +/- 0.3    | yes (league 2) |

## Verdict

Verdict: iterate

+0.9% +/- 0.3 at the gate at round 20: 0.4% above note 0072, short of the 0.5% predicted, and above credit 0 (+0.2% +/- 0.4, note 0076). One run of each. Fresh deals in note 0079.

Correction, 2026-12-21: this run learned from wrong chances of the partido (`partidoChances` played both seats with one bot instance, whose rival memory mixed them, so it folded almost every mano: 24-28 read 4.7%, played partidos give 14%). The result says nothing about the idea; it only describes the bot this run made.
