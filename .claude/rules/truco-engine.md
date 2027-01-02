---
paths:
  - "backend/app/truco/**"
  - "frontend/src/lib/truco/engine/**"
  - "backend/app/bots/**"
  - "backend/tests/truco/**"
  - "backend/tests/bots/**"
  - "docs/state-machine.md"
  - "docs/truco-variants.md"
---

# Truco's engine

The spec is `docs/rulebook-truco.md`; the code cites its numbers, so a rule never changes number (docs/adr/2026-12-27-trucos-rules-in-our-own-words.md).
Who may act in each phase: `docs/state-machine.md`. The variants (flor, falta envido...): `docs/truco-variants.md`.

**There are two engines, and they have to be equal:** `frontend/src/lib/truco/engine/`, which plays on this device, and the Python one, frozen, for online play (`docs/adr/2027-01-02-trucos-table-is-in-typescript.md`).
A rule changes in both: Python first, `make golden`, and then the TypeScript until `golden.test.ts` replays every table. To see what differs: `experiments/golden_tables.py --full DIR`, and `GOLDEN=DIR pnpm vitest run golden.test.ts`.
The names below are Python's; the TypeScript ones are the same in camelCase, in `contest.ts`, `picaPica.ts` and `match.ts`.

## The table

- Seats 0 to 5, and play moves right: seat + 1. Team 0 has the even seats. The hand is the player to the dealer's right.
- With three a side, the same reserved numbers face each other: `facing(seat) = seat + 3`. The helpers in `table.py` take the number of `players`.
- The deal is automated, so dealing errors, the cut and dropped cards are not modelled.

## Playing

- `Match.deal()` starts a hand, and closes the claims of the last one. `Match.play(action, seat)` applies a move, and `Match.signal(event)` an interactive signal.
- `actions_for(seat)` gives the legal moves, and `apply(action, seat)` makes one. Phase changes go only through `Contest._enter`.
- `Action.kind` values are the calls as they are sung (`no_quiero`, `vale_cuatro`), and English for the rest (`fold`, `cover`).

## The two modes (`GameConfig.mode`)

- **Strict:** only `to_act` acts, the envido is settled at once and truthfully, and a signal is a free move. A person always notices their partner's, a bot by chance (`signal_notice_p`), and a rival across may catch it (`signal_leak_q`); read with `Contest.signals_seen(seat)`.
- **Interactive:** any active player may sing out of turn, and that call lapses when a card is played. Players declare their tally and may lie; a `claim` checks it. It also has `challenge`, pardons, `cover`, `show` and timed signals.
- A new rule says which modes it applies to, and is tested in each.

## The formats (`GameConfig.format`), in both modes

| Format              | Seats | Hands                                                                                            |
| ------------------- | ----- | ------------------------------------------------------------------------------------------------ |
| `rulebook`        | 6     | full tables alternating with pica-pica (15.1)                                                       |
| `full_table`           | 6     | all full tables                                                                                     |
| `pairs_pica_pica` | 4     | as the rulebook, with two duels; ours, not in the rulebook                                  |
| `pairs`           | 4     | all full tables                                                                                     |
| `pica_pica`         | 2     | each hand is one `Contest`, scored like any hand: a falta envido is what the leader lacks, not 6 |

One against one has no partners, so no signals and no `team_fold`.

## What the rulebook leaves open

Decided by the project's owner, each with a test:

- Raising as an answer (retruco, vale cuatro) accepts the level before it.
- The envido can't be sung once a truco is accepted.
- Three signals per turn, and signals off turn as an option, are limits of ours.

## Server bots (`app/bots/`)

- Local strategies: each plays its own cards, in both modes. The five presets are in `settings.py`.
- `flor.py` says how a flor is sung and answered, for the browser's bots too.
- After a rule change run `make golden`: the TypeScript port has to replay the same games (`bots.md`).
