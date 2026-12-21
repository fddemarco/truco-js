# 0072 rl-calentador

2026-12-21

## Hypothesis

Fine-tuning rl-derecho-2 (note 0068) with calentador in the pool (derecho with warm 4: low envidos and folds for 4 manos, then a tanto of 27+ waits for the rival's envido to raise it; the champion wins only 68% against it) gains >= 3% of partidos against calentador and doesn't lose over the rest of the pool.

## Command

```
pnpm lab rl --iterations 20 --updates 30 --batch 400 --partidos 1 --memory 1 --pfsp 3 --magnet 0.5 --init rl-derecho-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho,calentador --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador --gate rl-derecho-2-clutch --seed 72 --slug rl-calentador --hypothesis 'Fine-tuning rl-derecho-2 (note 0068) with calentador in the pool (derecho with warm 4: low envidos and folds for 4 manos, then a tanto of 27+ waits for the rival'\''s envido to raise it; the champion wins only 68% against it) gains >= 3% of partidos against calentador and doesn'\''t lose over the rest of the pool.'
```

## Results

Gate: rl-derecho-2-clutch; eval: 2,000 duplicate partido pairs per opponent, seed 7, over odds2-pool-1, odds-tuned-1, smart-tuned-1, rl-partido-nomem, rl-maniac2-mem, caller, sheriff, mentiroso, envidioso, prolijo, maniac, scorekeeper, mirror, trampero, shover, camaleon, derecho, calentador.

| Iteration | Manos trained | Mean return | Entropy | Won over the pool | vs gate (paired) | Snapshot        |
| --------- | ------------- | ----------- | ------- | ----------------- | ---------------- | --------------- |
| 1         | 143,383       | 0.219       | 0.28    | 78.8%             | -0.3% +/- 0.1    | yes (league 1)  |
| 2         | 291,016       | 0.170       | 0.29    | 78.9%             | -0.2% +/- 0.1    | yes (league 2)  |
| 3         | 437,474       | 0.168       | 0.29    | 79.0%             | -0.1% +/- 0.1    | yes (league 3)  |
| 4         | 584,616       | 0.164       | 0.29    | 79.0%             | -0.1% +/- 0.1    | yes (league 4)  |
| 5         | 732,312       | 0.159       | 0.29    | 79.1%             | -0.0% +/- 0.1    | yes (league 5)  |
| 6         | 880,879       | 0.158       | 0.29    | 79.1%             | +0.0% +/- 0.1    | yes (league 6)  |
| 7         | 1,030,024     | 0.177       | 0.29    | 79.2%             | +0.1% +/- 0.1    | yes (league 7)  |
| 8         | 1,179,033     | 0.163       | 0.29    | 79.3%             | +0.1% +/- 0.1    | yes (league 8)  |
| 9         | 1,326,410     | 0.179       | 0.29    | 79.3%             | +0.2% +/- 0.1    | yes (league 9)  |
| 10        | 1,472,712     | 0.171       | 0.29    | 79.4%             | +0.2% +/- 0.1    | yes (league 10) |
| 11        | 1,619,966     | 0.171       | 0.30    | 79.4%             | +0.3% +/- 0.1    | yes (league 11) |
| 12        | 1,768,623     | 0.171       | 0.30    | 79.4%             | +0.3% +/- 0.1    | no              |
| 13        | 1,918,385     | 0.178       | 0.30    | 79.4%             | +0.3% +/- 0.2    | yes (league 12) |
| 14        | 2,065,722     | 0.178       | 0.30    | 79.5%             | +0.3% +/- 0.2    | yes (league 13) |
| 15        | 2,215,057     | 0.174       | 0.30    | 79.4%             | +0.3% +/- 0.2    | no              |
| 16        | 2,364,981     | 0.193       | 0.30    | 79.5%             | +0.4% +/- 0.2    | yes (league 14) |
| 17        | 2,513,713     | 0.187       | 0.30    | 79.6%             | +0.5% +/- 0.2    | yes (league 15) |
| 18        | 2,662,968     | 0.183       | 0.30    | 79.6%             | +0.5% +/- 0.2    | yes (league 16) |
| 19        | 2,813,375     | 0.170       | 0.31    | 79.5%             | +0.4% +/- 0.2    | no              |
| 20        | 2,963,090     | 0.174       | 0.31    | 79.6%             | +0.5% +/- 0.2    | yes (league 17) |

## Verdict

Verdict: iterate

+0.5% +/- 0.2 over the pool at the gate after 3.0M manos (without clutch, against a champion that has it). The fresh-seed check against calentador is note 0075.
