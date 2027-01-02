# 0053 signal-code-linear-4

2026-12-14

## Hypothesis

Private signal codes, linear grid of transmission error e by leak q (0-100%, notice p = 80%), against rivals who spy at the official meanings (local-sheriff@partner) and, as a control, rivals who ignore signals (local-sheriff@blind). coded (a scrambled code) minus partner: the spies read noise instead of our cards, so it should recover the leak's cost of signalling (notes 0051, 0052), about +1 point at q = 100% in 2 v 2 and less in 3 v 3, 0 at q = 0. trickster (deceptive code: top cards shown with low faces, weak hands with the ancho of swords' face) minus partner: unlike the plain liar (-1.9 / -5.3 at low q), partners are not fooled, so it should never cost more than noise at q = 0 and gain with q, more than coded, since spies fold to fake top cards and accept against hidden ones: +1 to +2 points at q = 100%. Against blind rivals both should be about 0 everywhere (the control). Error hurts the code no more than official signals.

## Command

```
pnpm lab team sweep --grid linear --players 4 --units 3000 --seed 61 --compare 'local-sheriff@coded/local-sheriff@partner/local-sheriff@partner;local-sheriff@trickster/local-sheriff@partner/local-sheriff@partner;local-sheriff@trickster/local-sheriff@partner/local-sheriff@blind' --slug signal-code-linear-4 --hypothesis 'Private signal codes, linear grid of transmission error e by leak q (0-100%, notice p = 80%), against rivals who spy at the official meanings (local-sheriff@partner) and, as a control, rivals who ignore signals (local-sheriff@blind). coded (a scrambled code) minus partner: the spies read noise instead of our cards, so it should recover the leak'\''s cost of signalling (notes 0051, 0052), about +1 point at q = 100% in 2 v 2 and less in 3 v 3, 0 at q = 0. trickster (deceptive code: top_cards shown with low faces, weak hands with the ancho of swords'\'' face) minus partner: unlike the plain liar (-1.9 / -5.3 at low q), partners are not fooled, so it should never cost more than noise at q = 0 and gain with q, more than coded, since spies fold to fake top_cards and accept against hidden ones: +1 to +2 points at q = 100%. Against blind rivals both should be about 0 everywhere (the control). Error hurts the code no more than official signals.'
```

## Results

3,000 duplicate match pairs per cell and comparison, 2 v 2, seed 61.

**local-sheriff@coded minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.6; * marks a cell outside it)

| e \ q | 0%   | 10%  | 20%  | 30%  | 40%   | 50%  | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ---- | ---- | ---- | ---- | ----- | ---- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +0.0 | -0.0 | +0.0 | +0.0 | +0.1  | +0.2 | +0.3* | +0.3* | +0.4* | +0.3  | +0.4* |
| 10%   | -0.2 | -0.3 | -0.1 | +0.1 | -0.3  | +0.0 | +0.1  | +0.3  | +0.2  | +0.5* | +0.2  |
| 20%   | -0.1 | -0.2 | -0.0 | -0.4 | -0.5* | -0.1 | -0.2  | -0.3  | -0.0  | -0.3  | -0.1  |
| 30%   | +0.0 | +0.2 | +0.3 | -0.3 | +0.1  | -0.1 | -0.2  | +0.0  | -0.1  | +0.0  | +0.6  |
| 40%   | -0.1 | +0.0 | +0.0 | -0.0 | -0.3  | +0.3 | -0.3  | +0.3  | +0.6  | +0.7  | +0.6  |
| 50%   | +0.2 | -0.0 | -0.4 | -0.1 | +0.4  | +0.3 | -0.1  | +0.2  | +0.3  | +0.5  | +0.4  |
| 60%   | +0.2 | -0.6 | -0.3 | +0.2 | +0.2  | +0.3 | +0.5  | +0.3  | +0.1  | +0.1  | +0.5  |
| 70%   | +0.3 | +0.2 | -0.3 | -0.1 | +0.5  | +0.3 | -0.1  | -0.4  | +0.1  | +0.4  | +0.1  |
| 80%   | +0.0 | +0.1 | -0.3 | +0.1 | -0.4  | -0.2 | +0.2  | +0.2  | +0.3  | +1.1* | +0.5  |
| 90%   | -0.4 | +0.4 | -0.1 | +0.2 | -0.3  | +0.3 | +0.3  | +0.5  | +0.5  | -0.6  | -0.0  |
| 100%  | +0.3 | +0.6 | +0.5 | +0.0 | -0.7  | -0.0 | -0.1  | +0.4  | +0.3  | +0.1  | -0.9* |

**local-sheriff@trickster minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 1.0; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +0.1  | +0.1  | +0.1  | -0.2  | +0.3  | +0.7* | +1.1* | +1.2* | +1.5* | +1.4* | +1.7* |
| 10%   | -0.7  | -0.6  | -0.7  | +0.1  | +0.1  | -0.4  | +0.1  | +0.4  | +1.0* | +0.8  | +1.1* |
| 20%   | +0.1  | -0.7  | -1.3* | -0.7  | -0.4  | +0.0  | +0.1  | +0.2  | +0.5  | +0.7  | +1.0* |
| 30%   | -0.7  | -0.8  | -0.4  | -0.7  | -0.1  | -0.5  | +0.1  | +0.5  | +0.5  | +0.0  | +0.8  |
| 40%   | -0.9  | -0.4  | -0.4  | -0.2  | +0.1  | -0.1  | +0.3  | +1.0* | +0.6  | +0.1  | +0.6  |
| 50%   | -0.9  | -0.9  | -0.6  | -0.7  | -0.7  | +0.5  | +0.3  | -0.1  | +0.1  | +0.3  | +0.0  |
| 60%   | -1.0* | -1.6* | -1.0  | -0.9  | -0.5  | -0.6  | -0.8  | +0.0  | -0.4  | -0.8  | -0.3  |
| 70%   | -1.4* | -1.6* | -1.3* | -1.8* | +0.3  | -1.2* | -1.1* | -0.7  | -0.5  | +0.0  | -0.9  |
| 80%   | -1.6* | -2.0* | -2.5* | -1.8* | -1.3* | -1.4* | -0.9  | -0.9  | -1.8* | -0.5  | -0.1  |
| 90%   | -2.3* | -2.5* | -1.9* | -1.9* | -1.8* | -1.3* | -1.4* | -1.8* | -1.4* | -1.7* | -1.7* |
| 100%  | -3.5* | -1.8* | -1.4* | -1.6* | -0.9  | -1.9* | -2.3* | -1.1* | -1.6* | -2.3* | -2.4* |

**local-sheriff@trickster minus local-sheriff@partner, both against local-sheriff@blind** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.9; * marks a cell outside it)

| e \ q | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   | 60%   | 70%   | 80%   | 90%   | 100%  |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 0%    | +0.1  | +0.1  | +0.1  | -0.2  | +0.1  | +0.1  | +0.2  | +0.0  | +0.0  | +0.1  | +0.2  |
| 10%   | -0.7  | -0.9* | -0.9* | -0.3  | -0.5  | -0.8* | -0.6  | -0.7  | -0.2  | -0.5  | -0.4  |
| 20%   | +0.1  | -1.0* | -1.4* | -1.0* | -0.9* | -0.5  | -0.4  | -0.7  | -0.9* | -0.6  | -0.8  |
| 30%   | -0.7  | -0.9  | -0.8  | -1.3* | -0.9  | -1.3* | -0.8  | -1.1* | -1.2* | -1.9* | -1.1* |
| 40%   | -0.9  | -0.6  | -0.9  | -0.8  | -0.9  | -1.2* | -0.7  | -0.6  | -0.4  | -1.1* | -1.1* |
| 50%   | -0.9  | -0.8  | -1.1* | -1.4* | -1.4* | -0.5  | -0.3  | -1.5* | -1.0  | -1.3* | -1.8* |
| 60%   | -1.0* | -1.9* | -1.4* | -1.2* | -1.3* | -1.5* | -1.9* | -1.4* | -1.6* | -2.8* | -2.2* |
| 70%   | -1.4* | -1.7* | -1.6* | -2.2* | -0.9  | -2.2* | -2.2* | -2.0* | -2.2* | -1.1* | -2.6* |
| 80%   | -1.6* | -2.0* | -2.7* | -2.6* | -2.0* | -2.6* | -1.7* | -1.6* | -2.7* | -2.5* | -2.3* |
| 90%   | -2.3* | -2.4* | -2.1* | -2.4* | -2.2* | -2.0* | -2.0* | -2.3* | -1.5* | -1.9* | -2.5* |
| 100%  | -3.5* | -1.9* | -1.9* | -2.1* | -2.0* | -2.4* | -2.4* | -1.7* | -2.2* | -3.6* | -2.6* |

841 s.

## Verdict

Verdict: iterate

2 v 2. A scrambled code is worth about 0: +0.3-0.4 at e = 0 and q of 60% or more (it hides signals the spies would read), noise elsewhere, so the leak costs less than note 0051 suggested once partners read the same signals. The deceptive code (trickster) does what lying could not: with no error it never costs anything, and it gains with the leak, +0.7 at q = 50% up to +1.7 at q = 100%, against spies only (about 0 against blind rivals, the control). But it is fragile to error: from e = 10% it loses against both spies and blind rivals, -1 to -3.5 points at e of 60% or more, because it signals every hand, weak ones too, so it exposes more signals to misreads, and a misread 'nothing' turns into a top card for the partner. A code needs error detection, or fewer messages, before it is worth using at a real table.
