# 0051 signal-noise-linear-4

2026-12-14

## Hypothesis

Signal noise, linear grid (e and q at 0, 10 ... 100%, notice p = 80%), same four comparisons as the log grid (notes 0047, 0048). Expected after the log grid: the value of reading partners does not vanish at high e but stays about +2 points even at e = 100%, because a misread signal is a random one, often a top card, so reading noise makes the sheriff core sing and accept more truco, and more aggression pays against sheriff teams; if so, part of what the log grid credited to information is aggression. Lean decays to 0 by e = 60% and never turns negative; lying costs about 2 points at low q and reaches break-even only at q of 60% or more.

## Command

```
pnpm lab team sweep --grid linear --players 4 --units 3000 --seed 51 --compare 'local-sheriff@partner/local-sheriff@mute/local-sheriff@partner;local-sheriff@partner/local-sheriff@deaf/local-sheriff@partner;local-sheriff@lean/local-sheriff@partner/local-sheriff@partner;local-sheriff@liar/local-sheriff@partner/local-sheriff@partner' --slug signal-noise-linear-4 --hypothesis 'Signal noise, linear grid (e and q at 0, 10 ... 100%, notice p = 80%), same four comparisons as the log grid (notes 0047, 0048). Expected after the log grid: the value of reading partners does not vanish at high e but stays about +2 points even at e = 100%, because a misread signal is a random one, often a top_card, so reading noise makes the sheriff core sing and accept more truco, and more aggression pays against sheriff teams; if so, part of what the log grid credited to information is aggression. Lean decays to 0 by e = 60% and never turns negative; lying costs about 2 points at low q and reaches break-even only at q of 60% or more.'
```

## Results

3,000 duplicate match pairs per cell and comparison, 2 v 2, seed 51.

**local-sheriff@partner minus local-sheriff@mute, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.9; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +1.5* | +1.5* | +1.2* | +1.0* | +0.9* | +0.8* | +0.6  | +0.7* | +0.7* | +0.5  | +0.4  |
| 10%   | +1.6* | +1.3* | +1.5* | +1.2* | +0.9* | +1.1* | +1.2* | +0.5  | +0.8* | +0.5  | +0.1  |
| 20%   | +0.8  | +1.4* | +1.3* | +1.0* | +1.1* | +1.6* | +1.5* | +1.0* | +0.9* | +0.3  | +0.2  |
| 30%   | +0.7  | +1.6* | +1.5* | +1.7* | +1.8* | +1.8* | +1.6* | +1.3* | +1.3* | +1.5* | +1.7* |
| 40%   | +1.7* | +1.1* | +1.8* | +1.7* | +1.3* | +1.2* | +1.2* | +1.7* | +2.0* | +1.1* | +1.5* |
| 50%   | +2.2* | +1.8* | +1.7* | +1.8* | +0.7  | +1.4* | +0.9  | +1.6* | +1.3* | +1.5* | +1.6* |
| 60%   | +1.7* | +1.8* | +1.8* | +2.1* | +1.7* | +1.8* | +1.6* | +1.5* | +1.5* | +3.0* | +2.2* |
| 70%   | +2.0* | +2.1* | +2.1* | +2.3* | +2.5* | +1.5* | +1.6* | +1.3* | +2.0* | +2.0* | +1.4* |
| 80%   | +2.1* | +1.9* | +1.9* | +2.0* | +2.9* | +1.7* | +2.3* | +2.1* | +1.9* | +1.8* | +1.4* |
| 90%   | +2.5* | +1.6* | +2.1* | +1.5* | +2.6* | +1.1* | +0.9  | +1.5* | +2.3* | +1.7* | +1.8* |
| 100%  | +2.3* | +2.0* | +2.5* | +1.7* | +2.0* | +2.5* | +1.5* | +1.6* | +2.6* | +1.8* | +1.1* |

**local-sheriff@partner minus local-sheriff@deaf, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.7; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +1.5* | +1.5* | +1.5* | +1.5* | +1.5* | +1.5* | +1.4* | +1.5* | +1.5* | +1.5* | +1.4* |
| 10%   | +1.6* | +1.6* | +1.6* | +1.8* | +1.6* | +2.0* | +1.8* | +1.6* | +1.8* | +1.7* | +1.7* |
| 20%   | +1.5* | +2.0* | +1.6* | +1.9* | +1.6* | +2.2* | +2.1* | +2.1* | +2.2* | +1.9* | +1.6* |
| 30%   | +1.3* | +1.6* | +1.9* | +1.7* | +1.6* | +1.9* | +2.0* | +1.5* | +2.4* | +2.1* | +2.0* |
| 40%   | +1.8* | +2.0* | +2.7* | +1.8* | +2.0* | +1.9* | +1.9* | +1.9* | +2.6* | +2.1* | +2.8* |
| 50%   | +2.0* | +2.0* | +2.2* | +1.7* | +1.3* | +1.9* | +1.9* | +2.5* | +2.5* | +1.8* | +2.6* |
| 60%   | +1.9* | +1.7* | +1.5* | +1.7* | +2.1* | +2.0* | +2.0* | +2.1* | +2.2* | +2.4* | +2.7* |
| 70%   | +2.6* | +2.1* | +1.9* | +2.5* | +2.1* | +2.6* | +2.4* | +2.3* | +2.1* | +2.2* | +2.4* |
| 80%   | +2.9* | +2.0* | +1.7* | +2.9* | +2.1* | +1.7* | +2.3* | +2.3* | +2.8* | +2.6* | +2.0* |
| 90%   | +2.8* | +1.9* | +2.6* | +2.7* | +1.8* | +1.4* | +2.0* | +2.2* | +2.1* | +2.6* | +2.0* |
| 100%  | +2.2* | +2.3* | +2.1* | +1.7* | +2.0* | +2.2* | +1.8* | +2.6* | +2.3* | +2.3* | +2.1* |

**local-sheriff@lean minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.3; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* | +0.4* |
| 10%   | +0.2  | +0.3* | +0.3* | +0.3* | +0.3* | +0.2  | +0.3* | +0.4* | +0.5* | +0.3* | +0.3* |
| 20%   | +0.5* | +0.4* | +0.4* | +0.4* | +0.3* | +0.2  | +0.1  | +0.2  | -0.0  | +0.3* | +0.1  |
| 30%   | +0.4* | +0.4* | +0.4* | +0.2* | +0.1  | +0.2  | +0.1  | +0.1  | +0.4* | +0.1  | +0.3* |
| 40%   | +0.4* | +0.3* | +0.3  | +0.3  | +0.3  | +0.2  | +0.1  | +0.1  | +0.1  | +0.0  | +0.0  |
| 50%   | +0.3* | +0.2  | +0.1  | +0.3  | +0.3* | +0.2  | +0.1  | -0.0  | +0.1  | +0.0  | +0.0  |
| 60%   | +0.2  | -0.0  | +0.0  | +0.1  | +0.1  | +0.2  | +0.4* | -0.0  | +0.2  | +0.1  | +0.3  |
| 70%   | +0.2  | -0.2  | +0.0  | +0.1  | +0.1  | +0.2  | +0.3  | -0.0  | +0.0  | +0.2  | -0.1  |
| 80%   | -0.1  | -0.2  | -0.1  | -0.1  | +0.1  | +0.1  | +0.1  | -0.3  | -0.1  | -0.1  | -0.1  |
| 90%   | -0.5* | -0.2  | -0.3  | -0.3* | -0.4* | +0.0  | -0.2  | -0.1  | -0.1  | -0.1  | -0.0  |
| 100%  | -0.7* | -0.4* | -0.4* | -0.2  | -0.3* | -0.4* | -0.1  | +0.1  | -0.1  | +0.0  | -0.2  |

**local-sheriff@liar minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 1.0; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%  | 80%  | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ---- | ---- | ----- | ----- |
| 0%    | -1.9* | -1.6* | -1.0* | -0.9* | -0.7  | -0.7  | -0.5  | -0.2 | +0.1 | +0.2  | +0.2  |
| 10%   | -1.0* | -1.6* | -1.5* | -1.4* | -0.4  | -0.8  | -1.2* | +0.1 | +0.2 | -0.1  | +1.1* |
| 20%   | -0.9  | -1.4* | -1.2* | -0.7  | -1.0* | -1.1* | -0.9  | -0.8 | -1.0 | -0.2  | +0.4  |
| 30%   | -0.7  | -1.2* | -1.5* | -1.6* | -1.5* | -1.4* | -1.5* | +0.1 | -1.0 | -0.0  | -0.1  |
| 40%   | -0.8  | -0.8  | -2.1* | -1.5* | -1.2* | -0.7  | -0.4  | +0.2 | -0.9 | +0.1  | -0.7  |
| 50%   | -1.4* | -0.8  | -1.7* | -1.0  | +0.2  | -0.0  | +0.4  | -0.2 | -0.7 | +0.3  | -0.1  |
| 60%   | -1.1* | -1.4* | -0.8  | -0.9  | -0.4  | +0.0  | +0.2  | -0.7 | -0.1 | -1.1* | -0.7  |
| 70%   | -2.0* | -1.3* | -0.6  | -1.0  | -0.8  | +0.1  | -0.1  | +0.3 | +0.4 | +0.4  | +0.2  |
| 80%   | -1.4* | -0.5  | -0.5  | -0.7  | -0.8  | +0.8  | -0.3  | -0.9 | -0.9 | +0.6  | +0.9  |
| 90%   | -1.5* | -0.4  | -1.2* | -1.1* | +0.2  | +0.7  | -0.1  | +0.1 | +0.4 | +0.3  | +0.4  |
| 100%  | -1.1* | -0.4  | -0.3  | +1.0  | +1.2* | +0.4  | +0.8  | +0.4 | +0.1 | +1.1  | +1.0  |

1059 s.

## Verdict

Verdict: keep

2 v 2. Confirmed: reading partners' signals is worth +1.5 points with no error and +2.1 at e = 100%, when every signal read is noise. With the sheriff core, reading pays as aggression (a read top card makes it sing and accept more truco), not as information: the sheriff thresholds are too cautious for team play. Signalling at e = 0 falls with the leak, +1.5 at q = 0 to +0.4 at q = 100% (spying rivals take about a point back), while at high error the leak stops mattering (+2 everywhere: rivals read noise too). Lean is the clean information curve: +0.4 at e = 0, gone by e = 40-50%, slightly negative (-0.2 to -0.7) from e = 90%. Lying costs 1.9 points at e = 0, q = 0 and breaks even from q = 70%; once partners can't read anyway (e of 80% or more) it is free or slightly positive (+1.0 at e = 100%, q = 100%).
