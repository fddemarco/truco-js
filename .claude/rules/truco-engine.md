---
paths:
  - "backend/app/truco/**"
  - "backend/app/bots/**"
  - "backend/tests/truco/**"
  - "backend/tests/bots/**"
  - "docs/state-machine.md"
  - "docs/truco-variants.md"
---

# Truco's engine

The spec is `docs/reglamento-truco.md`; the code cites its numbers, so a rule never changes number (docs/adr/2026-12-27-trucos-rules-in-our-own-words.md).
Who may act in each phase: `docs/state-machine.md`. The variants (flor, falta envido...): `docs/truco-variants.md`.

## The table

- Seats 0 to 5, and play moves right: seat + 1. Team 0 has the even seats. The mano is the player to the dealer's right.
- With three a side, the same reserved numbers face each other: `facing(seat) = seat + 3`. The helpers in `table.py` take the number of `players`.
- The deal is automated, so dealing errors, the cut and dropped cards are not modelled.

## Playing

- `Match.deal()` starts a mano, and closes the reclamos of the last one. `Match.play(action, seat)` applies a move, and `Match.sena(event)` an interactive seña.
- `actions_for(seat)` gives the legal moves, and `apply(action, seat)` makes one. Phase changes go only through `Contest._enter`.
- `Action.kind` values are the Spanish expressions (`no_quiero`, `me_voy_al_mazo`).

## The two modes (`GameConfig.mode`)

- **Strict:** only `to_act` acts, the envido is settled at once and truthfully, and a seña is a free move. A person always notices their partner's, a bot by chance (`sena_notice_p`), and a rival across may catch it (`sena_leak_q`); read with `Contest.senas_seen(seat)`.
- **Interactive:** any active player may sing out of turn, and that canto lapses when a card is played. Players declare their tanto and may lie; a `reclamar` checks it. It also has `objetar`, pardons, `tapar`, `mostrar` and timed señas.
- A new rule says which modes it applies to, and is tested in each.

## The formats (`GameConfig.format`), in both modes

| Format              | Seats | Manos                                                                                            |
| ------------------- | ----- | ------------------------------------------------------------------------------------------------ |
| `reglamento`        | 6     | redondas alternating with pica-pica (15.1)                                                       |
| `redonda`           | 6     | all redondas                                                                                     |
| `parejas_pica_pica` | 4     | as the reglamento, with two duelos; ours, not in the reglamento                                  |
| `parejas`           | 4     | all redondas                                                                                     |
| `pica_pica`         | 2     | each mano is one `Contest`, scored like any mano: a falta envido is what the leader lacks, not 6 |

One against one has no partners, so no señas and no `nos_vamos_al_mazo`.

## What the reglamento leaves open

Decided by the project's owner, each with a test:

- Raising as an answer (retruco, vale cuatro) accepts the level before it.
- The envido can't be sung once a truco is querido.
- Three señas per turn, and señas off turn as an option, are limits of ours.

## Server bots (`app/bots/`)

- Local strategies: each plays its own cards, in both modes. The five presets are in `settings.py`.
- `flor.py` says how a flor is sung and answered, for the browser's bots too.
- After a rule change run `make golden`: the TypeScript port has to replay the same games (`bots.md`).
