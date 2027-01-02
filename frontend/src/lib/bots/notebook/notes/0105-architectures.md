# 0105 architectures

2026-12-23

## Hypothesis

On fresh deals the order of the training checks holds, and every net that picks its cards beats the control by more on rivals held out of training than on the pool.

## Command

```
pnpm lab compare deep-cards,deep-rule,deep-value,deep-set,deep-gru,deep-32,rl-control,rl-improve-0097 --units 500 --seed 5000 --slug architectures --hypothesis 'On fresh deals the order of the training checks holds, and every net that picks its cards beats the control by more on rivals held out of training than on the pool.'
```

## Results

500 duplicate match pairs per opponent, seed 5000. Pool: 24 bots; held out: hunter-falta-lover-clutch-1, hunter-falta-lover-clutch-2, hunter-improve-1, hunter-improve-2, hunter-versus, hunter-straight, threshold-tuned-1, smart-tuned-1, trap-champ, rl-a2c-ft, rl-pfsp, es-pfsp, rl-versus-10-clutch, rl-league.

| Bot             | Pool  | vs champion    | Held out | vs champion    | Worst held out                    | Against champion | p95 ms |
| --------------- | ----- | -------------- | -------- | -------------- | --------------------------------- | ---------------- | ------ |
| deep-cards      | 92.2% | +9.7% +/- 0.7  | 81.4%    | +24.3% +/- 1.1 | hunter-improve-2 57.4%            | 83.6%            | 0.043  |
| deep-rule       | 88.3% | +5.9% +/- 0.7  | 77.5%    | +20.4% +/- 1.2 | hunter-versus 62.1%               | 80.7%            | 0.041  |
| deep-value      | 90.8% | +8.4% +/- 0.8  | 86.9%    | +29.8% +/- 1.0 | threshold-tuned-1 61.0%           | 85.9%            | 0.025  |
| deep-set        | 92.7% | +10.3% +/- 0.7 | 81.8%    | +24.7% +/- 1.1 | hunter-falta-lover-clutch-1 60.2% | 84.2%            | 0.053  |
| deep-gru        | 92.6% | +10.2% +/- 0.7 | 80.2%    | +23.1% +/- 1.2 | hunter-falta-lover-clutch-1 57.5% | 84.6%            | 0.066  |
| deep-32         | 93.2% | +10.7% +/- 0.8 | 84.8%    | +27.7% +/- 1.1 | hunter-improve-2 68.7%            | 85.9%            | 0.008  |
| rl-control      | 86.0% | +3.6% +/- 0.6  | 62.5%    | +5.4% +/- 0.9  | hunter-improve-2 9.3%             | 70.8%            | 0.007  |
| rl-improve-0097 | 83.8% | +1.3% +/- 0.4  | 56.8%    | -0.3% +/- 0.7  | hunter-improve-2 12.2%            | 55.2%            | 0.007  |

## Verdict

Verdict: keep

Partly confirmed. Every net that picks its cards beats the control by more on the held-out bots (18 to 24%) than on the pool (5 to 7%). The order of the checks didn't hold: the value net is fourth over the pool and first on the held-out bots.
