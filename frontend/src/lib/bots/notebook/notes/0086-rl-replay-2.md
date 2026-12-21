# 0086 rl-replay-2

2026-12-21

## Hypothesis

Same run as note 0085 with half the decisions replayed with every legal move on the same cards (--replay 4): rewarding each decision by what it is worth ends above note 0085 at the gate, and the bot pays maniac's falta envido with 31-33 of tanto more often than the champion does (53%).

## Command

```
pnpm lab rl --iterations 20 --eval-every 10 --workers 1 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 3 --magnet 0.5 --init rl-derecho-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho,calentador --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador --gate rl-derecho-2-clutch --seed 72 --credit 0.5 --slug rl-replay-2 --replay 4 --replay-share 0.5 --hypothesis 'Same run as note 0085 with half the decisions replayed with every legal move on the same cards (--replay 4): rewarding each decision by what it is worth ends above note 0085 at the gate, and the bot pays maniac'\''s falta envido with 31-33 of tanto more often than the champion does (53%).'
```

## Results

Gate: rl-derecho-2-clutch; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, rl-maniac2-mem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 10        | 1,377,267     | 0.264       | 0.24    | 78.9%             | -0.3% +/- 0.4    | yes (league 1) |
| 20        | 2,728,069     | 0.257       | 0.23    | 80.0%             | +0.9% +/- 0.5    | yes (league 2) |

## Verdict

Verdict: keep

Confirmed at the gate: +0.9% +/- 0.5 at round 20 (-0.3% +/- 0.4 at round 10), against +0.0% +/- 0.4 for note 0085. One run each, not yet checked on fresh deals.
