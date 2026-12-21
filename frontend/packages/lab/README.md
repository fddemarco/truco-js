# @juegos/lab

The bot lab's engine, for any game: it measures bots on duplicate units over worker
threads, compares a candidate with a baseline until the difference is clear, tunes params
by the cross-entropy method, and rates a field by Elo from a round robin. It never imports a
game: a game plugs in through an adapter (`src/game.ts`).

| Module                         | What it does                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `game.ts`                      | The contract: `LabGame` (id, module URL, rotations, metrics, `build`, `name`, `table`), `LabTable.play`, `Spec`, `Clock` |
| `runner.ts`                    | `runTask`: a range of duplicate units of one matchup; `unit`: the mean over the rotations                                |
| `pool.ts`, `worker.ts`         | Worker threads; each imports the game's adapter by `game.module`                                                         |
| `eval.ts`                      | `evaluate`: candidate (and baseline, paired) against a pool, up a ladder of unit counts; `format` writes the report      |
| `tune.ts`                      | Cross-entropy tuning over a space of params                                                                              |
| `ratings.ts`                   | `roundRobin` to Elo ratings, `misfits`, the meta-game's Nash mixture                                                     |
| `elo.ts`, `stats.ts`, `rng.ts` | Elo fit and tiers, mean +/- CI, the seeded RNG (`Rng`, `mix`); pure, the app uses them too                               |
| `conformance.ts`               | `checkGame`: the rules every adapter must pass, for the game's tests                                                     |
| `testing/highcard.ts`          | A toy game for the package's tests and as the smallest example adapter                                                   |

## Adding a game

1. Write an adapter module whose default export is a `LabGame` with `module: import.meta.url`
   (truco's: `src/lib/bots/lab/play.ts`; escoba's and chinchón's: `src/lib/escoba/lab/play.ts`, `src/lib/chinchon/lab/play.ts`). It must load in plain Node: relative `.ts`
   imports, erasable TypeScript only, no Vite aliases or DOM.
2. Key every deal by (seed, unit) and every bot's random stream by (seed, unit, rotation,
   role), so candidates on one seed are paired (see the docstring of `game.ts`).
3. Call `checkGame(game, a, b, { target })` from the game's tests.
4. Drive it: `new Pool(game)`, then `evaluate`, `tune` or `roundRobin`, or add it to
   `src/lib/lab/games.ts` and use the card games' command line (`pnpm games-lab <game> eval|tune|elo`).

Rules for this package: it imports nothing but itself and `node:` built-ins (a test checks),
and stays erasable TypeScript so Node runs it without a build.
