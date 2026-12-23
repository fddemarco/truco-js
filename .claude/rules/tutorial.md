---
paths:
  - "frontend/src/lib/tutorial/**"
  - "frontend/src/lib/components/tutorial/**"
  - "frontend/src/routes/truco/learn/**"
---

# Truco's learning tree

## Frontend

- `frontend/src/lib/tutorial/`: the learning tree: levels.ts (LEVELS in tree order, each with a tier and the levels it `requires`: steps of info, ronda, mano, tanto, envido and choice, lesson text as { es, en } like the reglamento pages, a practice format + mode each), advanced.ts (the advanced tier: probability and Bayes on the envido, expected value and partido equity, bluffing equilibrium;
  every number it asks for is recomputed in advanced.test.ts), champion.ts (the champion's tier: which card it plays, when it sings, accepts or leaves, and how it reads the rival;
  champion.test.ts plays the champion itself in the position of every question, so a promotion that changes a move fails there: run `pnpm lab habits`, then rewrite the lesson), habits.ts + habits.json (what the lab measured of the champion, written by `pnpm lab habits`: the lessons and their charts read their numbers from it), markdown.ts (lesson text: inline markdown with LaTeX math in `$…$` / `$$…$$`, typeset by KaTeX), truco.ts (the rules the lessons teach as pure functions citing the reglamento: rondaWinner, manoWinner (pardas), tanto, envidoPoints, trucoPoints, break-even and bluff odds, exact deck statistics, card removal (tantoDistributionGiven, pWinEnvido with the mano's ties), Bayes on a canto (posteriorAfterCanto), equilibrium bluff share and minimum acceptance, break-even in partido equity, the charts' curves: singValue and singBreakEven, which join accepting and bluffing, partidoChance and scoreBreakEven), lesson.ts (each step's options and expected answer, computed by truco.ts wherever a rule decides it), progress.svelte.ts (finished levels + best score in localStorage, `ready` once a level's prerequisites are done), practice.ts (a game against `prolijo` bots for a level;
  startAssisted: assisted mode's game, and the practice of a level with a `rival`), assisted.svelte.ts (Assistant: on this seat's turn asks a SeatStateSource for the seat's state in sim codes and the advisor for a move, plus a whisper line for it;
  httpSeatState is `GET /api/games/{id}/sim`, an engine in the browser would pass its own source), whispers.ts (casual play's assisted style: the champion's move told as an aside, "Pss... ancho de espadas y un tres, redoblaría la apuesta";
  a pool of lines per situation (card by its place in the hand, envido by tanto, truco strong or bluff, raises, answers to envido or truco, mazo) with the hand's cards and tanto filled in;
  Whisperer never repeats a pool's recent lines)
- `frontend/src/lib/components/tutorial/charts/`: the lessons' charts, shown by TutorialStat (a step's `stat`) and the Cheatsheet, each formula over its chart: Plot.svelte (axes, regions, thresholds, the reader's marker, moved by a tap, a drag or the sliders) draws AcceptChart, BluffChart, SingMap (accepting and bluffing on one map), EnvidoChart (Bayes against the break-even), ScoreChart (partidos against points) and EquilibriumMap;
  HabitsChart and RivalsChart draw habits.json. Every chart numbers its critical points and explains each under it (CriticalPoints.svelte): a new chart needs them too
