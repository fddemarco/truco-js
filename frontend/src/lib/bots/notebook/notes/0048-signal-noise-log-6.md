# 0048 signal-noise-log-6

2026-12-14

## Hypothesis

Signal noise, log grid (e and q at 1, 2, 4 ... 64%, notice p = 80%). Four paired comparisons against a signalling, spying partner-sheriff team: signalling (partner minus mute), reading partners (partner minus deaf), leaning on a partner's shown card (lean minus partner) and lying with fake top cards half the time the hand is weak (liar minus partner). Expected: signalling is worth little (note 0044) and falls as q grows, since spying rivals read it; reading loses value as e grows and turns negative past about 30%; lean is the most error-sensitive (it gives up a round on a partner's shown card) and turns negative once e passes 20-30%; lying loses at low q (it fools partners more than rivals) and gains only when q is high and e low.

## Command

```
pnpm lab team sweep --grid log --players 6 --units 3000 --seed 47 --compare 'local-sheriff@partner/local-sheriff@mute/local-sheriff@partner;local-sheriff@partner/local-sheriff@deaf/local-sheriff@partner;local-sheriff@lean/local-sheriff@partner/local-sheriff@partner;local-sheriff@liar/local-sheriff@partner/local-sheriff@partner' --slug signal-noise-log-6 --hypothesis 'Signal noise, log grid (e and q at 1, 2, 4 ... 64%, notice p = 80%). Four paired comparisons against a signalling, spying partner-sheriff team: signalling (partner minus mute), reading partners (partner minus deaf), leaning on a partner'\''s shown card (lean minus partner) and lying with fake top_cards half the time the hand is weak (liar minus partner). Expected: signalling is worth little (note 0044) and falls as q grows, since spying rivals read it; reading loses value as e grows and turns negative past about 30%; lean is the most error-sensitive (it gives up a round on a partner'\''s shown card) and turns negative once e passes 20-30%; lying loses at low q (it fools partners more than rivals) and gains only when q is high and e low.'
```

## Results

3,000 duplicate match pairs per cell and comparison, 3 v 3, seed 47.

**local-sheriff@partner minus local-sheriff@mute, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.7; * marks a cell outside it)

| e \ q | 1%    | 2%    | 4%    | 8%    | 16%   | 32%   | 64%   |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1%    | +1.1* | +1.1* | +1.1* | +1.3* | +0.7* | +1.0* | +1.1* |
| 2%    | +1.2* | +1.4* | +1.5* | +1.5* | +0.7* | +1.1* | +1.4* |
| 4%    | +1.3* | +1.3* | +1.4* | +1.5* | +1.1* | +1.2* | +1.3* |
| 8%    | +0.9* | +0.7* | +1.0* | +0.9* | +1.2* | +0.8* | +0.6  |
| 16%   | +0.6  | +0.6  | +0.9* | +1.3* | +0.7  | +1.1* | +1.1* |
| 32%   | +1.3* | +1.8* | +1.3* | +1.2* | +1.3* | +1.3* | +2.0* |
| 64%   | +0.4  | +0.7  | +0.7  | +0.9  | +0.8  | +1.4* | +0.7  |

**local-sheriff@partner minus local-sheriff@deaf, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.6; * marks a cell outside it)

| e \ q | 1%    | 2%    | 4%    | 8%    | 16%   | 32%   | 64%   |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1%    | +1.0* | +1.1* | +1.1* | +1.1* | +0.8* | +0.9* | +1.0* |
| 2%    | +1.1* | +1.2* | +1.2* | +1.2* | +0.9* | +1.0* | +1.1* |
| 4%    | +1.1* | +1.2* | +1.1* | +1.1* | +1.0* | +1.0* | +1.3* |
| 8%    | +1.0* | +0.9* | +0.9* | +0.9* | +1.2* | +0.8* | +0.9* |
| 16%   | +0.4  | +0.4  | +0.7* | +1.2* | +1.1* | +1.1* | +1.7* |
| 32%   | +0.9* | +1.1* | +1.1* | +0.8* | +1.2* | +0.9* | +1.5* |
| 64%   | -0.1  | +0.1  | +1.0* | +1.5* | +1.0* | +1.5* | +1.9* |

**local-sheriff@lean minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.3; * marks a cell outside it)

| e \ q | 1%    | 2%    | 4%    | 8%    | 16%   | 32%   | 64%   |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1%    | +0.4* | +0.5* | +0.5* | +0.5* | +0.4* | +0.5* | +0.3* |
| 2%    | +0.3* | +0.4* | +0.5* | +0.5* | +0.4* | +0.5* | +0.2  |
| 4%    | +0.4* | +0.4* | +0.5* | +0.6* | +0.4* | +0.4* | +0.2  |
| 8%    | +0.7* | +0.6* | +0.6* | +0.7* | +0.5* | +0.5* | +0.4* |
| 16%   | +0.7* | +0.6* | +0.6* | +0.7* | +0.4* | +0.4* | +0.5* |
| 32%   | +0.5* | +0.5* | +0.4* | +0.5* | +0.5* | +0.4* | +0.3* |
| 64%   | +0.3  | +0.3  | +0.3  | +0.2  | +0.3  | +0.3  | +0.4  |

**local-sheriff@liar minus local-sheriff@partner, both against local-sheriff@partner** (points of matches won; rows: transmission error e, columns: leak q; notice p = 80%; 95% interval about +/- 0.9; * marks a cell outside it)

| e \ q | 1%    | 2%    | 4%    | 8%    | 16%   | 32%   | 64%   |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1%    | -5.1* | -5.5* | -5.3* | -5.1* | -4.0* | -3.5* | -2.6* |
| 2%    | -5.3* | -5.6* | -5.3* | -5.2* | -3.9* | -3.5* | -2.7* |
| 4%    | -5.4* | -5.5* | -5.3* | -5.0* | -3.9* | -3.9* | -2.8* |
| 8%    | -4.7* | -4.4* | -4.8* | -4.1* | -4.6* | -3.0* | -2.1* |
| 16%   | -3.8* | -3.8* | -4.1* | -4.3* | -3.8* | -3.5* | -2.4* |
| 32%   | -3.6* | -3.8* | -3.3* | -3.4* | -3.9* | -3.2* | -1.9* |
| 64%   | -1.5* | -1.9* | -2.9* | -3.7* | -1.8* | -2.2* | -1.3* |

594 s.

## Verdict

Verdict: iterate

3 v 3, same shape with a stronger cost of lying. Signalling and reading are worth about +1 point; reading falls to 0 at e = 64% with little leak, as information should, but grows again with the leak at high error. Lean: +0.4-0.7 up to e = 32%, +0.3 at 64%. Lying costs 5 points at low q and low e (one lie fools two partners), and still 1.3-2.6 points at q = 64%: the leak and the error both shrink the cost, because rivals get fooled and partners misread the lie anyway, but it never pays. Iterate: separate information from aggression (linear grid to e = 100%).
