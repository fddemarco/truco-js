# 0085 rl-credit-half-2

2026-12-21

## Hypothesis

Note 0077 again with the chances of the partido corrected (one bot per seat, points by score bucket): its reward now matches played partidos, and it ends above note 0077's +0.9% at the gate.

## Command

```
pnpm lab rl --iterations 20 --eval-every 10 --workers 1 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 3 --magnet 0.5 --init rl-derecho-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho,calentador --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador --gate rl-derecho-2-clutch --seed 72 --credit 0.5 --slug rl-credit-half-2 --hypothesis 'Note 0077 again with the chances of the partido corrected (one bot per seat, points by score bucket): its reward now matches played partidos, and it ends above note 0077'\''s +0.9% at the gate.'
```

## Results

Gate: rl-derecho-2-clutch; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, rl-maniac2-mem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 10        | 1,418,551     | 0.206       | 0.27    | 79.2%             | +0.1% +/- 0.3    | yes (league 1) |
| 20        | 2,833,301     | 0.214       | 0.27    | 79.2%             | +0.0% +/- 0.4    | no             |

## Verdict

Verdict: drop

Refuted: +0.0% +/- 0.4 at the gate at round 20 (+0.1% +/- 0.3 at round 10), against note 0077's +0.9% +/- 0.3 with the wrong chances. One run each.
