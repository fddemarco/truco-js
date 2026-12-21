# 0084 rl-replay

2026-12-21

## Hypothesis

Same run as note 0077 with half the decisions replayed with every legal move on the same cards (--replay 4): learning in proportion to what a choice is worth ends above note 0077's +0.9% at the gate, and the bot pays a falta envido with 31-33 of tanto more often than the champion does against maniac (53%).

## Command

```
pnpm lab rl --iterations 20 --eval-every 10 --workers 2 --updates 30 --batch 400 --partidos 1 --memory 1 --replay 4 --replay-share 0.5 --pfsp 3 --magnet 0.5 --init rl-derecho-2 --lr 0.005 --ema 0.98 --self 0.1 --league 0.1 --pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,calculista,derecho,calentador --eval-pool odds2-pool-1,odds-tuned-1,smart-tuned-1,rl-partido-nomem,rl-maniac2-mem,caller,sheriff,mentiroso,envidioso,prolijo,maniac,scorekeeper,mirror,trampero,shover,camaleon,derecho,calentador --gate rl-derecho-2-clutch --seed 72 --credit 0.5 --slug rl-replay --hypothesis 'Same run as note 0077 with half the decisions replayed with every legal move on the same cards (--replay 4): learning in proportion to what a choice is worth ends above note 0077'\''s +0.9% at the gate, and the bot pays a falta envido with 31-33 of tanto more often than the champion does against maniac (53%).'
```

## Verdict

Verdict: drop

Stopped before its first check: the chances of the partido it learned from (partidoChances) were wrong. They were measured with one bot instance in both seats, whose rival memory then mixed the two, so it folded almost every mano. Rerun in note 0086.
