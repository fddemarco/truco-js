---
paths:
  - "frontend/src/lib/bots/**"
  - "frontend/packages/lab/**"
---

# Truco's browser bots and their lab

Client-side bots run in the browser of whoever hosts the game, on a TypeScript port of the strict engine. The lab runs the same port in Node.
The loop for improving them is the `bot-lab` skill, and what was learned is in `notebook/`. Escoba's and chinchón's are in `card-game-bots.md`.

## The sim (`sim/`)

- `duel.ts` and `match.ts` play one against one; `teamTable.ts` a full table hand with partners.
- **The Python engine is the spec.** Change a rule there, run `make golden`, then fix the TypeScript until `sim.test.ts` and `teamTable.test.ts` replay the games exactly.
- Cards and actions are small ints, in arrays allocated once. Every random stream is seeded and keyed (`Rng`, `mix`).

## The bots (`bots/`)

- A bot is a `BotSpec` in JSON: a family, a name and its params. `pnpm lab bots` lists them.
- **A bot sees only an `Observation`** (a `TeamObservation` with partners): never the real duel. Only `team:shared` and the lab's oracle and planner read their partners' cards.
  The `lesson` family knows the player's, because they are fixed: it is Rock teaching in the story, and nobody can choose it (`docs/adr/2026-12-28-a-lessons-cards-come-with-the-table.md`).
- What a bot is offered isn't every legal move: `observe` leaves out raising a lost hand and folding a sure one (`docs/adr/2026-12-28-bots-know-when-the-hand-is-decided.md`).
- Never change what a family does under params that have results: add a param whose default is the old behaviour, or a new family.
- The champion is of the `deep` family (ADR 0020): a net that sees the cards one by one and picks which to play.
- With partners, a bot is a core strategy and a signal layer, `<core>@<layer>` (`team.ts`), so that any core uses the signals in the same way. The champion with partners is a net (`teamdeep.ts`), and never folds, since its partners may be people.
- **It is of two kinds per format:** `team:champion` uses signals, and `team:shared` sees its whole team's cards and sits when the player plays a whole team alone (`docs/adr/2026-12-28-two-kinds-of-team-champion.md`).
- The rule cores on offer fold a truco their card on the table is winning. Train and measure against their `-table` versions, or a net learns to sing trucos it has already lost (note 0123).
- They also pay a falta envido as easily as an envido, so a net that meets only them sings it at will. Train against each one twice, as it is and as `reads-falta/90/<bot>` (`lab/faltaReader.ts`), which `team deep` does by default; `team falta` measures how a bot sings it.
- The champions with partners, of both kinds, are nets of 128 units, and the other team nets on offer of 32. `--widen 128` goes on from a small one, and `--init <small> --teacher <wide> --teach 150000 --minutes 0` teaches a small one what the wide one learned.
  `--falta-gap 0.1` makes a falta lost with a poor tally cost more, so the net sings fewer coin flips. Keep the search bot (`planner`) among the rivals of a long run, or the net forgets how to beat it (note 0199).
  The nets that share their cards need nets with signals among their rivals too, and one trained against the champion shows its holes (notes 0207 and 0210).
  Before promoting one, train a fresh net only against it (note 0213) and see how much it wins: over other bots a champion can look level and still have a hole. Then put that net among its rivals, once and not three times (notes 0242 and 0245).
  Rivals are drawn evenly in training: drawn by how hard they are, the net forgets the easy ones (notes 0163 to 0171).
- `cfr.json` is imported only by `cfr.ts`, and `teamChampions.json` only by `teamChampions.ts`: they are big, and the setup page must not load them.

## At the table

- `host.ts` turns the server's `BotState` into a sim position, dealing the hidden cards at random among those that replay the moves. When nothing replays it answers null, and the server's bot plays that move (ADR 0010).
- `roster.ts` has the bots on offer: `PICKS`, with their Elo and tier in `roster.json`. The champion is there at several levels, each with its title (`titles.ts`).
  A level forgets and misjudges, and never moves at random (`levels.ts`, `docs/adr/2026-12-28-weaker-bots-forget-and-misjudge.md`).
- **The other team nets on offer** are `TEAM_NETS` (`teamCatalog.ts`): one line each and, in `teamNets.json`, a net per table size (`pnpm lab team offer <net> --as <key>`).
  Menus, dice and the story call them `team:<key>`, and `team:<key>~50` is a weaker level. A new one needs its place in `EXTRA` (`lib/story/opens.ts`).
- What a player calls a rule bot with partners is its style and its signals in one name, "Sheriff bluffer" (`teamBotName`). No two may be alike.
- `teams.ts` offers team bots, the fair ones only: never the oracle, the planner, codes or cliques. A combination the player builds is kept in the browser for 30 days after its last save.
- Any of them plays in any format and mode; the champion on offer is each mode's own.

## The lab

- `frontend/packages/lab` (`@games/lab`) knows no game. It evaluates, tunes and rates through a `LabGame` adapter that passes `checkGame` ([README](../../frontend/packages/lab/README.md)). Truco's is `lab/play.ts`.
- `lab/` runs in Node without a build step: erasable TypeScript only (no enums, no parameter properties), and imports with `.ts`. The app never imports it.
- The threads that train a net run its passes in WASM SIMD (`lab/netSimd.ts`), to the same bits as `DeepNet`'s own: change both together, then `make net-simd`.
  A speedup of the sim, the bots or the lab is checked the same way: with the same seed, the net learned must not change.
- **The comment on top of `lab/cli.ts` lists every command and option** (`pnpm lab <command>`). The usual ones: `status`, `eval`, `tune`, `deep`, `compare`, `elo`, `promote`, and `team ...` for 2 v 2 and 3 v 3.
- After a promotion: `pnpm lab roster` (or `pnpm lab team roster`) for the table's ratings, and `pnpm lab habits` for the tutorial's champion lessons, whose tests fail if a move changed.
- Elo is anchored on the random bot = 1000. The tiers are in `packages/lab/src/elo.ts`.
- A new bot in `PICKS` changes an achievement (`achievements.md`).
