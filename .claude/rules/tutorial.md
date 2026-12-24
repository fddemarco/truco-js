---
paths:
  - "frontend/src/lib/tutorial/**"
  - "frontend/src/lib/components/tutorial/**"
  - "frontend/src/routes/truco/learn/**"
---

# Truco's learning path

## Frontend

- `frontend/src/lib/tutorial/`: the learning path: levels.ts (the types and LEVELS in the path's order, each with a tier and the `card` that draws it on the path: steps of info, ronda, mano, tanto, envido and choice, lesson text as { es, en } like the reglamento pages, a practice format + mode each), basic.ts, intermediate.ts, advanced.ts (the advanced tier: probability and Bayes on the envido, expected value and partido equity, bluffing equilibrium;
  every number it asks for is recomputed in advanced.test.ts), champion.ts (the champion's tier: which card it plays, when it sings, accepts or leaves, and how it reads the rival;
  champion.test.ts plays the champion itself in the position of every question, so a promotion that changes a move fails there: run `pnpm lab habits`, then rewrite the lesson), habits.ts + habits.json (what the lab measured of the champion, written by `pnpm lab habits`: the lessons and their charts read their numbers from it), markdown.ts (lesson text: inline markdown with LaTeX math in `$…$` / `$$…$$`, typeset by KaTeX), truco.ts (the rules the lessons teach as pure functions citing the reglamento: rondaWinner, manoWinner (pardas), tanto, envidoPoints, trucoPoints, break-even and bluff odds, exact deck statistics, card removal (tantoDistributionGiven, pWinEnvido with the mano's ties), Bayes on a canto (posteriorAfterCanto), equilibrium bluff share and minimum acceptance, break-even in partido equity, the charts' curves: singValue and singBreakEven, which join accepting and bluffing, partidoChance and scoreBreakEven), thumbs.ts (the quick counts), lesson.ts (each step's options and expected answer, computed by truco.ts wherever a rule decides it), progress.svelte.ts (finished levels + best score in localStorage), practice.ts (a game against `prolijo` bots for a level;
  startAssisted: assisted mode's game, and the practice of a level with a `rival`), assisted.svelte.ts (Assistant: on this seat's turn asks a SeatStateSource for the seat's state in sim codes and the advisor for a move, plus a whisper line for it;
  httpSeatState is `GET /api/games/{id}/sim`, an engine in the browser would pass its own source), whispers.ts (casual play's assisted style: the champion's move told as an aside, "Pss... ancho de espadas y un tres, redoblaría la apuesta";
  a pool of lines per situation (card by its place in the hand, envido by tanto, truco strong or bluff, raises, answers to envido or truco, mazo) with the hand's cards and tanto filled in;
  Whisperer never repeats a pool's recent lines)
- `frontend/src/lib/components/tutorial/charts/`: the lessons' charts, shown by TutorialStat (a step's `stat`) and the Cheatsheet, each formula over its chart. There are no tables: numbers to compare are rows of bars (Bars.svelte). TantoChart draws the chance of at least each tanto, TantoRivals that of someone having yours or more, ManoPie that of winning the envido as mano and as pie (the same curve one point apart); Plot.svelte (axes, regions, thresholds, the reader's marker, moved by a tap, a drag or the sliders) draws AcceptChart (the side that answers), SingChart (the side that sings), BluffChart, SingMap (accepting and bluffing on one map), EnvidoChart (Bayes against the break-even), ScoreChart (partidos against points) and EquilibriumMap;
  HabitsChart and RivalsChart draw habits.json. Every chart numbers its critical points and explains each under it in a line (CriticalPoints.svelte): a new chart needs them too.
  A critical point is where the reader's answer changes, so a chart that decides one thing has one; a place that is only interesting (where a line crosses zero) reads as a second decision and stays out

## Writing a lesson

- A step says one thing: a title of a few words, two or three sentences, and a picture or one chart.
- It teaches truco. How the app works, how a number was measured, and answers to what somebody asked while it was being built go in the docs, never in a lesson.
- A claim about the rules cites its rule number in a comment beside it, and a number comes from `truco.ts` or `habits.json`.
- A number is there only if the player can use it at the table: an odd, a point, a count to do in the head. Never one that boasts (partidos simulated, an Elo, the bot's win rate, the share of times it was seen doing something): say "casi siempre" or leave the sentence out.
- A quick count is a number to start from and what each step adds, not advice in other words. They are all in `thumbs.ts`, shown under their chart and together in the machete, and `thumbs.test.ts` holds each to the exact odds.
- One chart per step, never a table, and no arrows in the text or on the buttons.
- `content.test.ts` holds the lengths, the languages and the words that don't belong.
