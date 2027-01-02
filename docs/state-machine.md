# Hand state machine

`Contest` (`backend/app/truco/hand.py`), one full table hand or one duel de pica-pica, stores its
`phase`. Transitions go through `_enter` / `_settle_calls`, and `actions_for(seat)` dispatches
to one `_moves_<phase>` method shared by both rule modes. `tests/truco/test_phases.py` pins the
table below. The API exposes the phase as `GameView.phase`, and the UI prompt and the bots read
it instead of re-deriving it from `actions`.

## States of one contest (full table hand or one duel)

| Phase | Who acts | Legal moves (strict / interactive) | Leaves to |
|---|---|---|---|
| `PLAYING` | `turn` (interactive: any active player for calls, deck, cover, show, pardon) | play (only `turn`), envido family if `_envido_open`, truco or its raise if the team holds the right, deck, team fold (full table), signal (strict: up to `signals_per_turn` per seat between two moves, 3 by default; with `signals_off_turn` any active player may make them while another is to act); interactive adds out-of-turn calls, cover, show, pedir/accept apology | `ANSWERING` (call in turn), `PLAYING` (next player / next round), `FINISHED` |
| `ANSWERING` | the first active rival after the caller (interactive: any active rival) | quiero, no quiero; envido pending: a higher envido; truco pending: retruco/vale cuatro (raise = accept), envido if still open (envido first, 13.6); challenge if irregular (12.3); deck, team fold | `PLAYING`, `DECLARING` (interactive envido accepted), `ANSWERING` (raise), `FINISHED` |
| `DECLARING` (interactive) | `declaration.current` | declare N, son buenas (once someone declared) | `PLAYING` (envido scored, claims open) |
| `FINISHED` | nobody, except claims | claim (interactive, until the next cut / duel start) | — |

At a table with flor (`Scoring.flor`, [truco-variants.md](truco-variants.md)), a flor owed or waiting for an
answer is a gate over any of these phases, in both modes: `flor_turn` is the only seat that acts, with
flor, contraflor, contraflor al resto, quiero or no quiero, and the phase goes on where it was afterwards.

Cross-cutting: out-of-turn calls lapse when a card is played (13.5); 30 points ends the
contest at once (11.10); a team leaving entirely folds pending calls (8.5).

## Above it

These states are ways to read the classes, not names in the code.

- `PicaPicaHand`: `DUEL(i)` for i = 1..3, then `FINISHED`. Players of later duels may
  concede (deck, 15.5); claims on duel i stay open until duel i+1 starts (15.9).
- `Match`: `DEALING` → `IN_HAND` → `CLAIMS_OPEN` (interactive, until the next deal) →
  `DEALING` …, or `OVER` (sporting or administrative result) → `HOMOLOGATED`.
