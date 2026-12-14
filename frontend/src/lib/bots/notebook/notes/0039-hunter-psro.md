# 0039 hunter-psro

2026-12-14

## Hypothesis

A hunter trained against rl-psro (Nash-weighted sampling + magnet, note 0038) wins under 67% against it, the champion's exploitability (note 0029)

## Command

```
pnpm lab rl --partidos 1 --memory 1 --init rl-psro --self 0 --league 0 --pool rl-psro --eval-pool rl-psro --gate smart-tuned-1 --iterations 15 --workers 2 --slug hunter-psro --hypothesis 'A hunter trained against rl-psro (Nash-weighted sampling + magnet, note 0038) wins under 67% against it, the champion'\''s exploitability (note 0029)'
```
