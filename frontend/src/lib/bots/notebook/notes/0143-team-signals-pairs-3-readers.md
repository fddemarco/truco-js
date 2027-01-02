# 0143 team-signals-pairs-3-readers

2026-12-29

## Hypothesis

Against readers of the falta it never met (held out), the net trained with them beats the current champion by at least 3% of matches.

## Command

```
pnpm lab team compare team-signals-pairs-3 --vs team-signals-pairs-2 --players 4 --units 1000 --rows 1 --seed 16000 --pool 'reads-falta/32/26/25/local-sheriff-table@live;reads-falta/32/26/25/local-caller-table@live;reads-falta/32/26/25/local-maniac-table@live;reads-falta/32/28/25/local-tidy-table@live' --held-out 'reads-falta/32/26/25/local-tuned-table@partner;reads-falta/32/26/25/local-bluff-caller-table@live;reads-falta/30/26/25/local-envido-lover-table@live;reads-falta/31/28/25/local-falta-lover-table@live;reads-falta/32/26/25/planner:samples=4,share=0' --slug team-signals-pairs-3-readers --hypothesis 'Against readers of the falta it never met (held out), the net trained with them beats the current champion by at least 3% of matches.'
```

## Results

2 v 2, 1,000 duplicate match pairs per opponent, seed 16000. Pool: 4 teams; held out: reads-falta/32/26/25/local-tuned-table@partner, reads-falta/32/26/25/local-bluff-caller-table@live, reads-falta/30/26/25/local-envido-lover-table@live, reads-falta/31/28/25/local-falta-lover-table@live, reads-falta/32/26/25/planner:samples=4,share=0.

| Bot                  | Pool  | vs team-signals-pairs-2 | Held out | vs team-signals-pairs-2 | Worst held out                                           | Without signals | vs team-signals-pairs-2 | Against team-signals-pairs-2 | p95 ms |
| -------------------- | ----- | ----------------------- | -------- | ----------------------- | -------------------------------------------------------- | --------------- | ----------------------- | ---------------------------- | ------ |
| team-signals-pairs-3 | 87.7% | +4.4% +/- 0.9           | 81.1%    | -0.3% +/- 0.8           | reads-falta/30/26/25/local-envido-lover-table@live 76.8% | 83.1%           | +0.4% +/- 0.7           | 68.2%                        | 0.007  |

32 s.

## Verdict

Verdict: drop

Refuted: -0.3% +/- 0.8 against readers it never met; +4.4% against the ones it trained with.
