# 0082 rl-scramble

2026-12-21

## Hypothesis

Same run as note 0077 with half the manos started at a random point (the bot's first moves random, the rival's its own), picked by how rarely the situation was trained on: training on less repeated situations ends above note 0077's +0.9% at the gate.

## Command

```
pnpm lab rl --iterations 20 --eval-every 10 --workers 2 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 3 --magnet 0.5 --init rl-derecho-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho,calentador --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador --gate rl-derecho-2-clutch --seed 72 --credit 0.5 --scramble 0.5 --slug rl-scramble --hypothesis 'Same run as note 0077 with half the manos started at a random point (the bot'\''s first moves random, the rival'\''s its own), picked by how rarely the situation was trained on: training on less repeated situations ends above note 0077'\''s +0.9% at the gate.'
```

## Results

Gate: rl-derecho-2-clutch; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, rl-maniac2-mem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 10        | 1,155,630     | 0.011       | 0.24    | 78.5%             | -0.6% +/- 0.4    | yes (league 1) |
| 20        | 2,278,958     | -0.001      | 0.24    | 77.9%             | -1.2% +/- 0.5    | no             |

## Verdict

Verdict: drop

Refuted: -0.6% +/- 0.4 at the gate at round 10 and -1.2% +/- 0.5 at round 20, against +0.9% +/- 0.3 without it (note 0077). It trained on 2,278,958 manos, note 0077 on 2,862,743. One run of each.

Correction, 2026-12-21: this run learned from wrong chances of the partido (`partidoChances` played both seats with one bot instance, whose rival memory mixed them, so it folded almost every mano: 24-28 read 4.7%, played partidos give 14%). The result says nothing about the idea; it only describes the bot this run made.
