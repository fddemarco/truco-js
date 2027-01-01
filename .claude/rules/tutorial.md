---
paths:
  - "frontend/src/lib/tutorial/**"
  - "frontend/src/lib/components/tutorial/**"
  - "frontend/src/routes/truco/learn/**"
---

# Truco's learning path

Four tiers (basic, intermediate, advanced, champion) of levels, each level a card on the felt, none locked, and then the seminar. The pages are under `/truco/learn`.

- `levels.ts` has `LEVELS` in the path's order, and each tier its file. A step's text is `{ es, en }`, with LaTeX between `$`.
- **The numbers are worked out, never typed.** `truco.ts` has the rules and the odds as pure functions, and `lesson.ts` gets each step's answer from them.
- **The champion's tier follows the champion.** `champion.test.ts` plays it in the position of every question, so a promotion that changes a move fails there: run `pnpm lab habits` (it writes `habits.json`, which the lessons and their charts read), then rewrite the lesson.
- A level ends in a practice game (`practice.ts`) on this device: against the bots, or the level's own `rival`.
- The machete (`/truco/learn/machete`) is the quick counts (`thumbs.ts`) and each formula over its chart.

## The seminar (`seminar.ts`)

The paper about the bots (`lib/bots/notebook/research/2026-12-30-state-of-the-bots.md`) as the classes of a doctorate ([why](../../docs/ui-decisions/2027-01-01-a-doctorate-after-the-story.md)).

- It opens with `story().final` (`open.ts`), and without the `story` flag it isn't on the path. Never say what the end of the story is: it is a secret. To try it: `/dev`, Historia, Terminada.
- Its classes have a number and no card.
- What can be worked out is a pure function of `theory.ts`. What was measured is in `paper.ts`, and `paper.test.ts` reads each number again from the paper's tables: change the paper first.
- **It has rules of its own:** its formulas, the numbers measured and how the bots learnt belong in it, in up to 90 words a step. The rest of "Writing a lesson" holds: both languages, one chart per step, no tables, no arrows.
- Each class ends in a thesis about truco that a player can use. It says no more than the paper shows: what was measured once, or in six partidos, says so.
- A number in a text needs its check in `seminar.test.ts`.

## Charts (`components/tutorial/charts/`)

- A step shows one by its name in `stat` (`TutorialStat`). `Plot.svelte` draws curves and `Bars.svelte` rows to compare. There are no tables.
- Every chart numbers its critical points and explains each in a line under it (`CriticalPoints.svelte`): a new chart needs them too.
- A critical point is where the reader's answer changes, so a chart that decides one thing has one. A place that is only interesting reads as a second decision: leave it out.

## Writing a lesson

- A step says one thing: a title of a few words, two or three sentences, and a picture or one chart.
- It teaches truco. How the app works, how a number was measured, and answers to what somebody asked while it was being built go in the docs, never in a lesson.
- A claim about the rules cites its rule number in a comment beside it, and a number comes from `truco.ts` or `habits.json`.
- A number is there only if the player can use it at the table: an odd, a point, a count to do in the head. Never one that boasts (partidos simulated, an Elo, the bot's win rate, the share of times it was seen doing something): say "casi siempre" or leave the sentence out.
- A quick count is a number to start from and what each step adds, not advice in other words. They are all in `thumbs.ts`, shown under their chart and together in the machete, and `thumbs.test.ts` holds each to the exact odds.
- One chart per step, never a table, and no arrows in the text or on the buttons.
- `content.test.ts` holds the lengths, the languages and the words that don't belong.
