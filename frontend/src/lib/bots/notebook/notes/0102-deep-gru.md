# 0102 deep-gru

2026-12-23

## Hypothesis

The same with a GRU reading the manos in order: better than the set, since it sees changes of style.

## Command

```
pnpm lab deep --teacher rl-improve-0097 --minutes 15 --slug deep-gru --history gru --hypothesis 'The same with a GRU reading the manos in order: better than the set, since it sees changes of style.'
```

## Results

Started by imitating rl-improve-0097 over 40,000 partidos (cross-entropy 0.269).

Gate: champion; checks: 1,000 duplicate partido pairs per opponent, seed 7, over the training pool.

| Minutes | Partidos trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | ---------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0                | 0.0%            | 0.00    | 83.2%             | +1.5% +/- 0.3    |
| 5       | 50,400           | 76.8%           | 0.26    | 90.0%             | +8.2% +/- 0.5    |
| 10      | 95,600           | 81.4%           | 0.26    | 92.4%             | +10.6% +/- 0.5   |
| 15      | 142,400          | 82.3%           | 0.26    | 92.9%             | +11.1% +/- 0.5   |

## Verdict

Verdict: drop

Not shown: +11.1% at the check against +10.7% for the set and +10.5% without a learned memory, but level on fresh deals (+10.2%, +10.3%, +9.7%, each +/- 0.7; note 0105), from 27% fewer partidos than deep-cards.
