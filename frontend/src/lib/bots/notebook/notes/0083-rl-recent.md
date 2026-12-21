# 0083 rl-recent

2026-12-21

## Hypothesis

Same run as note 0077 with a memory of the rival's last few manos added to the totals (--recent 1): seeing the order (folds first, raises later) ends above note 0077's +0.9% at the gate, with a larger gain against calentador.

## Command

```
pnpm lab rl --iterations 20 --eval-every 10 --workers 2 --updates 30 --batch 400 --partidos 1 --memory 1 --recent 1 --pfsp 3 --magnet 0.5 --init rl-derecho-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho,calentador --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador --gate rl-derecho-2-clutch --seed 72 --credit 0.5 --slug rl-recent --hypothesis 'Same run as note 0077 with a memory of the rival'\''s last few manos added to the totals (--recent 1): seeing the order (folds first, raises later) ends above note 0077'\''s +0.9% at the gate, with a larger gain against calentador.'
```

## Results

Gate: rl-derecho-2-clutch; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, rl-maniac2-mem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 10        | 1,436,268     | 0.216       | 0.27    | 79.4%             | +0.3% +/- 0.3    | yes (league 1) |
| 20        | 2,854,899     | 0.209       | 0.27    | 79.7%             | +0.6% +/- 0.4    | yes (league 2) |

## Verdict

Verdict: iterate

+0.6% +/- 0.4 at the gate at round 20, against +0.9% +/- 0.3 without the recent memory (note 0077), both with the wrong chances. One run each.

Correction, 2026-12-21: this run learned from wrong chances of the partido (`partidoChances` played both seats with one bot instance, whose rival memory mixed them, so it folded almost every mano: 24-28 read 4.7%, played partidos give 14%). The result says nothing about the idea; it only describes the bot this run made.
