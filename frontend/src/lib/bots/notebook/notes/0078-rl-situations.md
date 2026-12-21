# 0078 rl-situations

2026-12-21

## Hypothesis

Same start, pool, seed and number of manos as note 0077 (credit 0.5), but on random situations: sessions of 18 manos against one rival, the score drawn at random before every mano and the rival's memory carried on. It ends at or above note 0077 at the gate, and gains more from random scores (the start metric).

## Command

```
pnpm lab rl --iterations 20 --eval-every 10 --workers 2 --updates 30 --batch 400 --situations 18 --memory 1 --pfsp 3 --magnet 0.5 --init rl-derecho-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho,calentador --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador --gate rl-derecho-2-clutch --seed 72 --credit 0.5 --slug rl-situations --hypothesis 'Same start, pool, seed and number of manos as note 0077 (credit 0.5), but on random situations: sessions of 18 manos against one rival, the score drawn at random before every mano and the rival'\''s memory carried on. It ends at or above note 0077 at the gate, and gains more from random scores (the start metric).'
```

## Results

Gate: rl-derecho-2-clutch; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, rl-maniac2-mem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 10        | 2,160,000     | 0.185       | 0.28    | 79.1%             | +0.0% +/- 0.2    | yes (league 1) |
| 20        | 4,320,000     | 0.208       | 0.28    | 79.0%             | -0.2% +/- 0.3    | no             |

## Verdict

Verdict: drop

Refuted: -0.2% +/- 0.3 at the gate at round 20, against +0.9% +/- 0.3 for whole partidos with the same credit (note 0077). It played more manos than note 0077, not the same number as the hypothesis says: 4,320,000 against 2,862,743. The start metric was not run on it. One run of each.

Correction, 2026-12-21: this run learned from wrong chances of the partido (`partidoChances` played both seats with one bot instance, whose rival memory mixed them, so it folded almost every mano: 24-28 read 4.7%, played partidos give 14%). The result says nothing about the idea; it only describes the bot this run made.
