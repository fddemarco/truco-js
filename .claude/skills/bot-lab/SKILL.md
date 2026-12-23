---
name: bot-lab
description: Improve the client-side truco bots with the lab's loop - ask `pnpm lab status` for the next step, ideate, build, evaluate (hypothesis first, paired against the champion), tune, give a verdict, promote, and commit after each step. Use when asked to improve, tune, evaluate or iterate on the bots, or to run the bot lab.
---

# The bot lab loop (/bot-lab)

```
status -> ideate | build | evaluate | tune -> verdict -> promote? -> insight -> commit -> status
```

Everything runs from `frontend/` as `pnpm lab <command>` (`src/lib/bots/lab/cli.ts` lists them).
The notebook is `frontend/src/lib/bots/notebook/`: `notes/NNNN-slug.md`, `ideas.md`, `insights.md`,
saved bots in `bots/`, tuning spaces in `spaces/`. The champion and the hall of fame are in
`src/lib/bots/champions.json`.

**Arguments:** `/bot-lab` loops until a stop condition, `/bot-lab N` stops after N commits,
`/bot-lab once` does one step.

## 1. Ask

`pnpm lab status` names the next step. Don't re-derive it.

| next               | do                                                                     |
| ------------------ | ---------------------------------------------------------------------- |
| run note N         | run the command in the note                                            |
| verdict on note N  | read its results, then `pnpm lab verdict N keep                        | drop | iterate "summary"` |
| build the top idea | section 2, then evaluate it                                            |
| ideate             | section 3                                                              |
| three drops        | re-ideate from the weakest matchups, commit the ideas, stop for Franco |

## 2. Build and evaluate

- **A new idea is a new bot family or a new param**, in `src/lib/bots/bots/<family>.ts`, registered
  in `bots/index.ts`, with a unit test of the new logic. Bots see only an `Observation`; never
  read the real duel. Never change what an existing family does under the same params once it
  has results: add a param (default = old behaviour) or a family.
- **Evaluate against the champion, hypothesis first:**
  `pnpm lab eval <bot> --vs champion --hypothesis "beats the champion by >= 2% of partidos" --slug name`.
  The note is written before the run. Use `--metric mano` for a quick first look; promote only
  on `partido` (the default).
- **The ladder is automatic** (2k, 10k, 50k, 200k duplicate pairs per opponent) and stops as
  soon as the paired difference is clear of 0 or smaller than `--min-effect`. Don't run past it.
- **Read the weakest matchups**, not just the pool line. `pnpm lab play <a> <b> --seed N` shows a
  partido move by move when a result surprises you.
- **Tuning:** write `notebook/spaces/<name>.json` (see `frontend/packages/lab/src/tune.ts`), then
  `pnpm lab tune <name> --hypothesis "..."`. Only the replay on the fresh seed counts.

- **A bot for the table that isn't the champion** needs a style of its own: `pnpm lab style <bot>`
  (its nearest bot of the table must be farther than the bar), and `pnpm lab hedge <bot>,<others>`
  for how it does against its worst rivals. Then add it to `BASELINES` (`lab/catalog.ts`),
  `roster()` (`lab/ratings.ts`) and `PICKS` (`roster.ts`), and run `pnpm lab elo` and
  `pnpm lab roster`.

- **RL:** the champion is a `deep` net (ADR 0020). `pnpm lab deep --init champion --minutes 40
--slug name --hypothesis "..."` goes on from it; without `--init` a new shape starts by imitating
  a teacher. Use the same minutes to compare designs. Then `pnpm lab compare name,other`: over the
  pool and over bots held out of training. Never train against a bot in `HELD_OUT` (`compare.ts`).
  `pnpm lab improve` is the older loop, for `rl` champions only. `pnpm lab leaks <bot>` lists where
  a bot loses by choosing badly.

## 3. Ideate

Sources, in order: the weakest matchups of the last notes, partidos the champion lost
(`pnpm lab play champion <opp>`), `insights.md`, and the roadmap in `ideas.md`. Each idea is one
line in `ideas.md`: priority, what changes, why it should help, how we'd see it.

## 4. Decide

- **keep**: the paired difference over the pool is clear of 0 in the candidate's favour, and the
  bot fits the time budget (p95 under 20 ms per decision). Equal and simpler or faster also keeps.
- **drop**: not better. **iterate**: promising but unresolved; the follow-up is a new note.
- A keep that beats the champion on a fresh seed is promoted: `pnpm lab promote <bot>` (the old
  champion joins the hall of fame). Between two that beat it, the one that does better on the
  held-out bots (ADR 0020). Don't train exploiters to check it (ADR 0009).
- Then one line in `insights.md` citing the note, and tick or drop the idea in `ideas.md`.

## 5. Commit after every step

`cd frontend && pnpm lint && pnpm test` must pass. Commit the bot code, its test and the notebook,
one commit per step: `NNNN <slug>: <verdict> (<key number>)`, e.g.
`0001 threshold-tuned: keep (+18.1% +/- 0.6 vs mentiroso)`.

## Stop when

The budget is spent, three verdicts in a row are drops, or something needs Franco: a rule that
seems wrong, a bot the Observation can't express, a new dependency.

## Keep the notebook honest

Never edit a hypothesis or a result after its run, never delete a note, every note ends with a
verdict, and an insight always cites a note. Verdicts and insights say what was measured. Name a
cause only when a run changed that one thing, say when it was a single run, and correct in place
a conclusion that later turns out unsupported.
