# 0087 rl-versus

2026-12-21

## Hypothesis

Same run as note 0086 with the chances of the partido measured against each rival instead of against itself (--versus 1). The bot wins about 79% over this pool, so a bet that looks fair between equals costs it; pricing moves against the real rival ends above note 0086 at the gate and at least 0.5% above the champion.

## Command

```
pnpm lab rl --iterations 20 --eval-every 10 --workers 1 --updates 30 --batch 400 --partidos 1 --memory 1 --replay 4 --replay-share 0.5 --versus 1 --pfsp 3 --magnet 0.5 --init rl-derecho-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho,calentador --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador --gate rl-derecho-2-clutch --seed 72 --credit 0.5 --slug rl-versus --hypothesis 'Same run as note 0086 with the chances of the partido measured against each rival instead of against itself (--versus 1). The bot wins about 79% over this pool, so a bet that looks fair between equals costs it; pricing moves against the real rival ends above note 0086 at the gate and at least 0.5% above the champion.'
```

## Results

Gate: rl-derecho-2-clutch; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, rl-maniac2-mem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 10        | 1,480,477     | 0.269       | 0.24    | 81.2%             | +2.1% +/- 0.2    | yes (league 1) |
| 20        | 2,974,056     | 0.280       | 0.23    | 82.5%             | +3.4% +/- 0.3    | yes (league 2) |

## Verdict

Verdict: keep

Confirmed at the gate: +2.1% +/- 0.2 at round 10 and +3.4% +/- 0.3 at round 20, against +0.9% +/- 0.5 for note 0086. Exploitability of the round 10 version in note 0090.
