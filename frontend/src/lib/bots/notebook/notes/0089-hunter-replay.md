# 0089 hunter-replay

2026-12-21

## Hypothesis

Exploitability of note 0087's rl-replay-2-clutch: a hunter with note 0071's settings (seed 29) wins no more against it than the 66.6% it won against the champion.

## Command

```
pnpm lab rl --iterations 15 --eval-every 5 --updates 30 --batch 400 --partidos 1 --memory 1 --init rl-replay-2-clutch --lr 0.003 --self 0 --league 0 --pool rl-replay-2-clutch --eval-pool rl-replay-2-clutch --gate smart-tuned-1 --seed 29 --workers 2 --slug hunter-replay --hypothesis 'Exploitability of note 0087'\''s rl-replay-2-clutch: a hunter with note 0071'\''s settings (seed 29) wins no more against it than the 66.6% it won against the champion.'
```
