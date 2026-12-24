---
paths:
  - "frontend/src/lib/learn/**"
  - "frontend/src/lib/guide/**"
  - "frontend/src/lib/*/course.ts"
  - "frontend/src/lib/*/guide.ts"
---

# Lessons and how to play, for any game

## Frontend

- `frontend/src/lib/learn/`: the tutorial kit any game uses (truco keeps its own path in tutorial/, on the same screens): course.ts (Course, Level, Step: info, choice, number, each with an optional `figure`, a game's own component;
  a practice is a table's create body, or `{ href }` for a one-player game;
  `cards("7o 12e J1")`, `answer` (the one right option, throws on none or several) and `lowest`, so a game's course states the rule, not the index), check.ts (courseProblems: every course test runs it), progress.svelte.ts (finished levels and best score per game, localStorage `learn:<game>`;
  reading never writes state, so it works inside `$derived`), LessonPlayer.svelte (truco's Lesson look: a step at a time, the explanation after each answer, score, a practice game against a bot through `createTable`, next level), LessonPage.svelte (a level by id), CourseMap.svelte (a course's page).
  Truco's pages and these share what they look like: LearnHeader.svelte (a cross and the title), LearnPath.svelte (the next level with its one button, then every level as a tile on the felt: truco's a card, the others their number), LessonBar.svelte (the cross and the progress bar, nothing else: no level name, no buttons) and LessonNav.svelte (Atrás and Continuar)
- `frontend/src/lib/guide/`: how to play any game, the same page in the table menu and at `<game>/rules`: guide.ts (`Guide`: the controls and keys, then the examples;
  `cards("7o 12e")`, `guideProblems`), GuideView.svelte (controls on top with the jump to the reglamento, examples, the whole reglamento), Examples.svelte (each one a picture on felt with a line of text and its result), CardRow.svelte, KeyList.svelte (hidden on touch screens), RulesPage.svelte (the page's shell).
  Each game writes its own `lib/<game>/guide.ts` (truco: lib/tutorial/guide.ts, drawn by HowToPlay), whose sums and winners come from the game's own rule helpers and fail at load when wrong;
  guides.test.ts checks them all. A figure cards can't tell is a component of the game (casita/Figure, solitario/Figure)
