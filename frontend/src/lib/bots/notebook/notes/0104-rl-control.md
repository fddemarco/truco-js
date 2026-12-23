# 0104 rl-control

2026-12-23

## Hypothesis

The control: today's net (32 units, no cards, the card by rule) trained about as long as deep-cards, from the same start and against the same pool, gains less than 3% over the champion.

## Command

```
pnpm lab rl --init rl-improve-0097 --iterations 12 --updates 150 --batch 400 --partidos 1 --memory 1 --credit 0.5 --replay 4 --replay-share 0.5 --versus 1 --pfsp 1 --self 0.1 --league 0 --ema 0.98 --magnet 0.5 --lr 0.005 --entropy 0.01 --random-start 0.3 --pool random,prolijo,envidioso,cauteloso,mentiroso,ahorrativo,caller,sheriff,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador,remador,codicioso,zorro,faltero,rl-faltero-clutch,rl-derecho-2-clutch,rl-maniac2-mem,rl-partido-nomem,odds2-pool-1 --eval-pool random,prolijo,envidioso,cauteloso,mentiroso,ahorrativo,caller,sheriff,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador,remador,codicioso,zorro,faltero,rl-faltero-clutch,rl-derecho-2-clutch,rl-maniac2-mem,rl-partido-nomem,odds2-pool-1 --gate champion --eval-every 4 --slug rl-control --hypothesis 'The control: today'\''s net (32 units, no cards, the card by rule) trained about as long as deep-cards, from the same start and against the same pool, gains less than 3% over the champion.'
```

## Results

Gate: champion; eval: 2,000 duplicate partido pairs per opponent, seed 7, over random, prolijo, envidioso, cauteloso, mentiroso, ahorrativo, caller, sheriff, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador, remador, codicioso, zorro, faltero, rl-faltero-clutch, rl-derecho-2-clutch, rl-maniac2-mem, rl-partido-nomem, odds2-pool-1.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot       |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | -------------- |
| 4         | 3,347,057     | 0.414       | 0.20    | 83.7%             | +3.4% +/- 0.3    | yes (league 1) |
| 8         | 6,769,330     | 0.429       | 0.20    | 84.6%             | +4.3% +/- 0.3    | yes (league 2) |
| 12        | 10,230,655    | 0.451       | 0.19    | 85.1%             | +4.8% +/- 0.3    | yes (league 3) |

## Verdict

Verdict: iterate

Refuted: +4.8% +/- 0.3 at the gate, above the 3% predicted; +3.6% +/- 0.6 on fresh deals (note 0105). Still a third of what the nets that pick their cards gain, and 9.3% against its worst held-out rival.
