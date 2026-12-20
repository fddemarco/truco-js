# 0066 trap-champ-h2h

2026-12-20

## Hypothesis

Two habits that beat the champion by hand (notebook/human g1, g2: slow-play a strong last card after winning ronda 1, and raise a ronda-3 truco holding 7 de oro or better) win more than half of duplicate partidos head to head against the champion it wraps.

## Command

```
pnpm lab eval trap-champ --pool champion --hypothesis 'Two habits that beat the champion by hand (notebook/human g1, g2: slow-play a strong last card after winning ronda 1, and raise a ronda-3 truco holding 7 de oro or better) win more than half of duplicate partidos head to head against the champion it wraps.' --slug trap-champ-h2h
```

## Results

**trap-champ: 50.9% +/- 0.5 partidos won against the pool (better)**

2,000 duplicate partido pairs per opponent, seed 1, target 30, 1.3 s. ms per decision: trap-champ mean 0.0063, p50 0.0050, p95 0.0078.

| Opponent | trap-champ    |
| -------- | ------------- |
| champion | 50.9% +/- 0.5 |
| pool     | 50.9% +/- 0.5 |

## Follow-up: which habit, and over the pool

Ablations head to head against the champion, 10,000 duplicate pairs each (`--pool champion --ladder 10000`):

| Bot                     | Slow play | Raise from | vs champion                 |
| ----------------------- | --------- | ---------- | --------------------------- |
| both, as first run      | on        | 7 de oro   | 50.9% +/- 0.5 (2,000 pairs) |
| no raise                | on        | 7 de oro   | 50.0% +/- 0.1               |
| no slow play            | off       | 7 de oro   | 51.2% +/- 0.2               |
| raise only              | off       | 3          | 52.0% +/- 0.2               |
| raise only (trap-champ) | off       | 2          | 52.2% +/- 0.3               |
| raise only              | off       | 1 falso    | 52.1% +/- 0.3               |
| raise only              | off       | 12         | 51.9% +/- 0.3               |
| both (trap-slow-champ)  | on        | 7 de oro   | 51.4% +/- 0.2               |

The raise is the whole effect; slow play adds nothing. Over the pool (`pnpm lab eval trap-champ --vs champion --ladder 2000`, 160 s): **+0.1% +/- 0.0**, +1.8% +/- 0.6 against rl-partido-nomem (the same leak, another RL net), -0.3% +/- 0.2 against scorekeeper, every other matchup within +/- 0.2.

The leak is real but narrow: the champion sings the truco for the last ronda without seeing my card and pays the raise with a 3 or a 10 (g1 mano 22, g2 manos 9, 11, 19). Only RL bots leak it, so it barely moves the pool; a person who notices it gains about 2% of partidos.

## Verdict

Verdict: keep

Raising the last-ronda truco with a 2 or better beats the champion 52.2% head to head and +0.1% over the pool; slow play adds nothing. Not promoted: the gain is a patch over one RL leak, better closed in training.
