# 0054 signal-code-linear-6

2026-12-14

## Hypothesis

Private signal codes, linear grid of transmission error e by leak q (0-100%, notice p = 80%), against rivals who spy at the official meanings (local-sheriff@partner) and, as a control, rivals who ignore signals (local-sheriff@blind). coded (a scrambled code) minus partner: the spies read noise instead of our cards, so it should recover the leak's cost of signalling (notes 0051, 0052), about +1 point at q = 100% in 2 v 2 and less in 3 v 3, 0 at q = 0. trickster (deceptive code: top cards shown with low faces, weak hands with the ancho of swords' face) minus partner: unlike the plain liar (-1.9 / -5.3 at low q), partners are not fooled, so it should never cost more than noise at q = 0 and gain with q, more than coded, since spies fold to fake top cards and accept against hidden ones: +1 to +2 points at q = 100%. Against blind rivals both should be about 0 everywhere (the control). Error hurts the code no more than official signals.

## Command

```
pnpm lab team sweep --grid linear --players 6 --units 3000 --seed 61 --compare 'local-sheriff@coded/local-sheriff@partner/local-sheriff@partner;local-sheriff@trickster/local-sheriff@partner/local-sheriff@partner;local-sheriff@trickster/local-sheriff@partner/local-sheriff@blind' --slug signal-code-linear-6 --hypothesis 'Private signal codes, linear grid of transmission error e by leak q (0-100%, notice p = 80%), against rivals who spy at the official meanings (local-sheriff@partner) and, as a control, rivals who ignore signals (local-sheriff@blind). coded (a scrambled code) minus partner: the spies read noise instead of our cards, so it should recover the leak'\''s cost of signalling (notes 0051, 0052), about +1 point at q = 100% in 2 v 2 and less in 3 v 3, 0 at q = 0. trickster (deceptive code: top_cards shown with low faces, weak hands with the ancho of swords'\'' face) minus partner: unlike the plain liar (-1.9 / -5.3 at low q), partners are not fooled, so it should never cost more than noise at q = 0 and gain with q, more than coded, since spies fold to fake top_cards and accept against hidden ones: +1 to +2 points at q = 100%. Against blind rivals both should be about 0 everywhere (the control). Error hurts the code no more than official signals.'
```

## Results

3,000 duplicate match pairs per cell and comparison, 3 v 3, seed 61.

**local-sheriff@coded minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.6; * marks a cell outside it)

| e \ q | 0%   | 10%   | 20%  | 30%  | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ---- | ----- | ---- | ---- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +0.0 | +0.1  | +0.1 | +0.1 | +0.3* | +0.2  | +0.3  | +0.3  | +0.3  | +0.3* | +0.4* |
| 10%   | -0.3 | -0.0  | +0.0 | +0.2 | +0.3  | +0.4  | +0.7* | +0.8* | +0.6* | +0.6* | +0.3  |
| 20%   | -0.4 | -0.6* | -0.4 | +0.2 | +0.3  | +0.3  | +0.4  | +0.2  | +0.1  | +0.1  | +0.5  |
| 30%   | -0.5 | -0.3  | +0.0 | +0.3 | +0.2  | +0.2  | +0.1  | +0.5  | +0.6  | +0.4  | +0.1  |
| 40%   | +0.4 | +0.7* | +0.1 | +0.2 | +0.6  | +0.5  | +0.1  | -0.1  | +0.2  | +1.1* | -0.3  |
| 50%   | -0.5 | +0.5  | +0.1 | +0.3 | +0.0  | +0.4  | -0.2  | -0.2  | +0.2  | +0.7  | +0.2  |
| 60%   | -0.1 | +0.6  | -0.2 | -0.7 | -0.1  | -0.2  | -0.8  | +0.0  | -0.8* | -0.2  | -0.1  |
| 70%   | +0.1 | -0.2  | -0.2 | +0.1 | -0.4  | +0.0  | +0.1  | +0.5  | +0.1  | +0.9* | +0.3  |
| 80%   | -0.5 | -0.5  | -0.1 | +0.1 | +0.1  | -0.1  | +0.1  | +0.2  | -0.9* | +0.4  | +0.3  |
| 90%   | -0.4 | -0.1  | +0.1 | -0.0 | -0.1  | +0.2  | -0.2  | +0.2  | -0.2  | +0.1  | -0.1  |
| 100%  | +0.0 | -0.3  | -0.4 | +0.3 | -0.2  | -1.0* | -0.8  | -0.6  | -0.1  | -0.4  | +0.0  |

**local-sheriff@trickster minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 1.0; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | -0.3  | +0.0  | +0.2  | +0.4  | +0.7* | +0.7* | +1.0* | +0.8* | +1.1* | +1.3* | +1.3* |
| 10%   | -1.0* | -0.5  | -0.1  | -1.1* | -0.7  | +0.2  | +0.4  | +1.3* | +1.0* | +0.8  | +0.8  |
| 20%   | -0.8  | -0.6  | -1.0* | -0.6  | -1.4* | +0.1  | -0.3  | +0.8  | +0.3  | -0.2  | +1.0* |
| 30%   | -1.8* | -1.6* | -2.3* | -1.5* | -1.0* | -1.0* | -0.8  | +0.2  | +0.4  | +0.6  | +0.9  |
| 40%   | -2.1* | -2.4* | -1.9* | -1.4* | -1.4* | -1.5* | -0.9  | -0.3  | -0.2  | -0.3  | -0.1  |
| 50%   | -2.5* | -2.5* | -1.5* | -1.6* | -1.3* | -1.1* | -1.5* | -1.4* | -0.9  | +0.0  | -0.1  |
| 60%   | -3.9* | -3.0* | -2.3* | -2.8* | -1.4* | -2.6* | -2.2* | -1.7* | -2.0* | -1.3* | -0.1  |
| 70%   | -3.2* | -4.4* | -2.7* | -2.2* | -2.3* | -2.2* | -1.6* | -1.8* | -1.5* | -1.9* | -2.8* |
| 80%   | -4.0* | -3.7* | -4.1* | -2.0* | -2.8* | -2.5* | -2.2* | -2.4* | -3.2* | -1.5* | -1.3* |
| 90%   | -3.9* | -3.9* | -3.3* | -3.7* | -2.6* | -3.1* | -2.5* | -2.6* | -2.2* | -2.2* | -2.0* |
| 100%  | -3.8* | -4.5* | -3.7* | -3.3* | -3.9* | -4.0* | -2.8* | -3.4* | -3.7* | -2.7* | -3.4* |

**local-sheriff@trickster minus local-sheriff@partner, both against local-sheriff@blind** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.9; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | -0.3  | -0.1  | -0.2  | -0.2  | -0.1  | -0.1  | -0.1  | -0.2  | -0.2  | -0.2  | -0.3  |
| 10%   | -1.0* | -0.9* | -0.5  | -1.8* | -1.4* | -0.7  | -0.1  | -0.1  | -1.0* | -1.2* | -1.2* |
| 20%   | -0.8  | -0.6  | -1.8* | -1.5* | -1.6* | -1.1* | -1.2* | -0.6  | -1.8* | -2.2* | -1.8* |
| 30%   | -1.8* | -1.6* | -2.5* | -1.9* | -2.4* | -2.5* | -2.0* | -1.3* | -1.3* | -1.6* | -2.2* |
| 40%   | -2.1* | -2.5* | -2.4* | -2.2* | -2.2* | -2.3* | -1.6* | -1.8* | -2.2* | -2.6* | -2.9* |
| 50%   | -2.5* | -2.8* | -2.2* | -2.1* | -2.5* | -2.9* | -3.0* | -3.0* | -2.7* | -2.9* | -2.2* |
| 60%   | -3.9* | -3.1* | -2.9* | -3.5* | -2.8* | -3.8* | -3.1* | -3.4* | -3.2* | -2.7* | -2.5* |
| 70%   | -3.2* | -4.6* | -3.3* | -2.9* | -3.6* | -3.7* | -2.9* | -3.3* | -3.4* | -3.2* | -3.4* |
| 80%   | -4.0* | -4.2* | -4.8* | -3.2* | -3.5* | -3.8* | -3.4* | -3.2* | -4.6* | -2.8* | -3.5* |
| 90%   | -3.9* | -4.2* | -3.8* | -4.8* | -4.1* | -4.0* | -4.4* | -3.8* | -3.3* | -3.6* | -3.2* |
| 100%  | -3.8* | -4.9* | -4.5* | -3.7* | -4.3* | -5.1* | -3.6* | -4.6* | -3.6* | -4.5* | -4.2* |

1152 s.

## Verdict

Verdict: iterate

3 v 3, same shape as 2 v 2 (note 0053), with error hurting more. Scrambled code: +0.3-0.8 at low error and q of 40% or more, 0 elsewhere. Trickster with no error: free at low q and +0.7 to +1.3 from q = 40% against spies, about 0 against blind rivals (the control). With error it loses against both, -1 at e = 10% and -3 to -5 at e = 100%: signalling every hand, weak ones too, doubles the signals a misread can corrupt, and in 3 v 3 each one reaches two partners. Deceiving spies pays only with clean transmission.
