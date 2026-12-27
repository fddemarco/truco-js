# Hand state machine

`Contest` (`backend/app/truco/hand.py`), one mano redonda or one duelo de pica-pica, stores its
`phase`. Transitions go through `_enter` / `_settle_cantos`, and `actions_for(seat)` dispatches
to one `_moves_<phase>` method shared by both rule modes. `tests/truco/test_phases.py` pins the
table below. The API exposes the phase as `GameView.phase`, and the UI prompt and the bots read
it instead of re-deriving it from `actions`.

## States of one contest (mano redonda or one duelo)

| Phase | Who acts | Legal moves (strict / interactive) | Leaves to |
|---|---|---|---|
| `PLAYING` | `turn` (interactive: any active player for cantos, mazo, tapar, mostrar, pardon) | jugar (only `turn`), envido family if `_envido_open`, truco or its raise if the team holds the right, mazo, nos vamos (redonda), seña (strict: up to `senas_per_turn` per seat between two moves, 3 by default; with `senas_off_turn` any active player may make them while another is to act); interactive adds out-of-turn cantos, tapar, mostrar, pedir/aceptar perdón | `ANSWERING` (canto in turn), `PLAYING` (next player / next ronda), `FINISHED` |
| `ANSWERING` | the first active rival after the chanter (interactive: any active rival) | quiero, no quiero; envido pending: a higher envido; truco pending: retruco/vale cuatro (raise = accept), envido if still open (envido first, 13.6); objetar if irregular (12.3); mazo, nos vamos | `PLAYING`, `DECLARING` (interactive envido querido), `ANSWERING` (raise), `FINISHED` |
| `DECLARING` (interactive) | `declaration.current` | declarar N, son buenas (once someone declared) | `PLAYING` (envido scored, reclamos open) |
| `FINISHED` | nobody, except reclamos | reclamar (interactive, until the next cut / duelo start) | — |

At a table with flor (`Scoring.flor`, [truco-variants.md](truco-variants.md)), a flor owed or waiting for an
answer is a gate over any of these phases, in both modes: `flor_turn` is the only seat that acts, with
flor, contraflor, contraflor al resto, quiero or no quiero, and the phase goes on where it was afterwards.

Cross-cutting: out-of-turn cantos lapse when a card is played (13.5); 30 points ends the
contest at once (11.10); a team leaving entirely folds pending cantos (8.5).

## Above it

These states are ways to read the classes, not names in the code.

- `PicaPicaHand`: `DUEL(i)` for i = 1..3, then `FINISHED`. Players of later duelos may
  concede (mazo, 15.5); reclamos on duelo i stay open until duelo i+1 starts (15.9).
- `Match`: `DEALING` → `IN_HAND` → `CLAIMS_OPEN` (interactive, until the next deal) →
  `DEALING` …, or `OVER` (sporting or administrative result) → `HOMOLOGATED`.
