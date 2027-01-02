# 0052 signal-noise-linear-6

2026-12-14

## Hypothesis

Signal noise, linear grid (e and q at 0, 10 ... 100%, notice p = 80%), same four comparisons as the log grid (notes 0047, 0048). Expected after the log grid: the value of reading partners does not vanish at high e but stays about +2 points even at e = 100%, because a misread signal is a random one, often a top card, so reading noise makes the sheriff core sing and accept more truco, and more aggression pays against sheriff teams; if so, part of what the log grid credited to information is aggression. Lean decays to 0 by e = 60% and never turns negative; lying costs about 2 points at low q and reaches break-even only at q of 60% or more.

## Command

```
pnpm lab team sweep --grid linear --players 6 --units 3000 --seed 51 --compare 'local-sheriff@partner/local-sheriff@mute/local-sheriff@partner;local-sheriff@partner/local-sheriff@deaf/local-sheriff@partner;local-sheriff@lean/local-sheriff@partner/local-sheriff@partner;local-sheriff@liar/local-sheriff@partner/local-sheriff@partner' --slug signal-noise-linear-6 --hypothesis 'Signal noise, linear grid (e and q at 0, 10 ... 100%, notice p = 80%), same four comparisons as the log grid (notes 0047, 0048). Expected after the log grid: the value of reading partners does not vanish at high e but stays about +2 points even at e = 100%, because a misread signal is a random one, often a top_card, so reading noise makes the sheriff core sing and accept more truco, and more aggression pays against sheriff teams; if so, part of what the log grid credited to information is aggression. Lean decays to 0 by e = 60% and never turns negative; lying costs about 2 points at low q and reaches break-even only at q of 60% or more.'
```

## Results

3,000 duplicate match pairs per cell and comparison, 3 v 3, seed 51.

**local-sheriff@partner minus local-sheriff@mute, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.9; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +0.9* | +0.7* | +0.7* | +0.9* | +0.8* | +0.7* | +0.8* | +0.8* | +0.8* | +0.8* | +0.8* |
| 10%   | +1.1* | +1.2* | +1.2* | +0.8* | +1.1* | +1.0* | +0.9* | +0.5  | +0.3  | +0.7  | +0.9* |
| 20%   | +0.7  | +0.4  | +1.3* | +1.0* | +1.1* | +1.0* | +0.5  | +1.2* | +1.0* | +0.5  | +1.3* |
| 30%   | +0.4  | +0.9* | +0.6  | +1.0* | +0.9* | +1.2* | +0.6  | +0.9* | +1.3* | +0.9* | +0.7  |
| 40%   | +0.4  | +0.5  | +0.5  | +0.9* | +1.7* | +1.0* | +0.8  | +0.9  | +1.8* | +0.5  | +1.4* |
| 50%   | +0.5  | +1.1* | +0.9  | +0.5  | +0.5  | +1.1* | +0.8  | +0.8  | +1.2* | +2.1* | +1.9* |
| 60%   | +1.1* | +0.4  | +1.1* | +1.0* | +0.7  | +0.1  | +1.1* | +1.9* | +1.1* | +1.9* | +1.3* |
| 70%   | +0.2  | +0.1  | +0.6  | +0.6  | +0.8  | +0.5  | +0.1  | +0.9  | +1.3* | +0.7  | +2.1* |
| 80%   | +0.7  | -0.7  | +0.4  | +0.2  | +0.6  | +1.1* | +1.5* | +1.2* | +1.8* | +2.0* | +1.4* |
| 90%   | +0.5  | +0.2  | +0.3  | +0.9  | +0.9  | +0.7  | +1.4* | +1.1* | +1.0* | +2.0* | +2.1* |
| 100%  | -1.1* | -0.5  | +0.1  | +0.1  | +0.9  | +1.5* | +1.7* | +2.3* | +1.8* | +1.5* | +1.8* |

**local-sheriff@partner minus local-sheriff@deaf, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.7; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +0.9* | +0.9* | +0.9* | +1.0* | +1.1* | +1.0* | +0.9* | +0.9* | +0.8* | +0.9* | +1.0* |
| 10%   | +0.8* | +0.7* | +1.0* | +1.1* | +1.1* | +1.4* | +0.6* | +1.2* | +1.3* | +1.2* | +1.1* |
| 20%   | +1.1* | +0.7* | +1.1* | +1.1* | +0.9* | +1.2* | +0.9* | +1.5* | +1.8* | +1.5* | +1.7* |
| 30%   | +0.7* | +0.6  | +0.6  | +0.8* | +0.8* | +1.3* | +0.6  | +1.4* | +1.3* | +1.9* | +1.0* |
| 40%   | +0.3  | +0.3  | +0.9* | +0.7  | +1.2* | +1.4* | +1.2* | +1.5* | +2.1* | +1.8* | +1.8* |
| 50%   | +0.3  | +0.8* | +0.7  | +0.6  | +0.4  | +0.8* | +1.3* | +1.7* | +2.1* | +1.5* | +1.7* |
| 60%   | +0.4  | +0.8* | +1.2* | +0.9* | +0.7  | +0.6  | +1.8* | +2.1* | +1.2* | +2.0* | +1.8* |
| 70%   | +0.1  | -0.3  | +0.5  | +0.6  | +1.3* | +1.5* | +1.3* | +1.1* | +2.4* | +1.7* | +2.0* |
| 80%   | +0.4  | -0.1  | +0.6  | +0.7  | +1.0* | +1.6* | +1.4* | +1.8* | +1.4* | +1.9* | +1.9* |
| 90%   | -0.2  | -0.3  | -0.1  | +0.8  | +0.7  | +1.0* | +1.1* | +1.4* | +1.6* | +2.1* | +1.6* |
| 100%  | -0.6  | -0.7  | +0.2  | +0.2  | +1.0* | +1.1* | +1.6* | +1.7* | +1.5* | +2.0* | +1.8* |

**local-sheriff@lean minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.3; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +0.5* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* |
| 10%   | +0.5* | +0.4* | +0.4* | +0.4* | +0.7* | +0.4* | +0.4* | +0.4* | +0.4* | +0.5* | +0.6* |
| 20%   | +0.5* | +0.5* | +0.4* | +0.5* | +0.4* | +0.4* | +0.4* | +0.6* | +0.6* | +0.5* | +0.4* |
| 30%   | +0.4* | +0.4* | +0.7* | +0.4* | +0.4* | +0.3* | +0.6* | +0.3* | +0.4* | +0.4* | +0.4* |
| 40%   | +0.7* | +0.6* | +0.3  | +0.4* | +0.4* | +0.1  | +0.5* | +0.5* | +0.4* | +0.6* | +0.2  |
| 50%   | +0.2  | +0.3  | +0.2  | +0.4* | +0.2  | +0.4* | +0.4* | +0.1  | +0.1  | +0.5* | +0.7* |
| 60%   | -0.0  | +0.3  | +0.0  | +0.1  | +0.3  | +0.8* | +0.7* | +0.5* | +0.0  | +0.2  | +0.5* |
| 70%   | +0.0  | +0.4* | +0.4  | +0.4* | +0.4  | +0.5* | +0.8* | +0.1  | -0.1  | +0.4* | +0.6* |
| 80%   | +0.4* | +0.2  | +0.4  | +0.4* | -0.0  | +0.0  | +0.4* | +0.4* | +0.2  | +0.5* | +0.3  |
| 90%   | +0.4* | +0.4* | +0.1  | +0.2  | +0.1  | +0.3  | +0.2  | +0.4  | -0.0  | +0.3  | +0.2  |
| 100%  | +0.3  | -0.1  | +0.3  | +0.2  | -0.1  | +0.2  | +0.2  | +0.5* | -0.1  | +0.2  | +0.1  |

**local-sheriff@liar minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 1.0; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | -5.3* | -4.8* | -4.3* | -3.8* | -3.4* | -2.9* | -2.5* | -2.1* | -1.9* | -1.6* | -1.4* |
| 10%   | -4.8* | -3.9* | -3.9* | -3.1* | -3.0* | -2.6* | -2.1* | -1.8* | -1.7* | -0.6  | -0.7  |
| 20%   | -5.2* | -3.5* | -3.6* | -3.5* | -3.3* | -1.7* | -1.9* | -2.3* | -1.5* | -0.8  | -1.5* |
| 30%   | -4.8* | -3.2* | -3.4* | -2.9* | -2.6* | -2.6* | -1.4* | -1.6* | -1.1* | -1.1* | -0.4  |
| 40%   | -3.9* | -3.2* | -2.6* | -2.7* | -2.4* | -2.1* | -1.3* | -1.7* | -1.4* | -0.3  | -0.3  |
| 50%   | -2.7* | -3.1* | -2.6* | -2.1* | -2.1* | -0.8  | -0.6  | -0.7  | -1.5* | -1.3* | -1.2* |
| 60%   | -3.4* | -2.6* | -3.2* | -2.5* | -1.0  | -1.0  | -0.7  | -1.2* | -0.5  | -1.4* | -0.6  |
| 70%   | -3.1* | -1.5* | -2.6* | -2.1* | -1.9* | -0.8  | -0.7  | -2.2* | -1.1* | -1.1* | -0.8  |
| 80%   | -3.0* | -1.1* | -1.4* | -0.5  | -0.9  | -0.9  | -0.8  | -0.5  | -0.5  | -0.2  | +0.5  |
| 90%   | -2.1* | -1.9* | -1.6* | -1.5* | -0.5  | -0.7  | -0.8  | -0.5  | -0.7  | -0.3  | -0.5  |
| 100%  | -0.7  | -1.0  | -0.9  | +0.5  | -0.7  | -0.4  | -0.3  | -0.7  | +0.1  | +0.6  | +0.3  |

1468 s.

## Verdict

Verdict: keep

3 v 3. Here reading is information: +0.9 to +1.0 at e = 0 for any leak, down to 0 (and -0.6 at e = 100%) when the leak is low. It rises again with the leak at high error (+1.8 to +2.1 at q of 80% or more), where rivals who spy react to our noisy signals and an aggressive reader exploits their fear. Signalling: +0.8 at e = 0, flat in the leak; at e = 100% it goes from -1.1 (q = 0) to +1.8 (q = 100%). Lean: +0.4-0.5 up to e = 40%, about +0.2 above. Lying is the costliest signal policy: -5.3 points at e = 0, q = 0, shrinking linearly with the leak to -1.4 at q = 100%, and with the error, reaching break-even only at e = 100%. One fake top card misleads two partners and helps only through the rivals who notice it.
