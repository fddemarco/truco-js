---
paths:
  - "frontend/src/lib/learn/**"
  - "frontend/src/lib/guide/**"
  - "frontend/src/lib/*/course.ts"
  - "frontend/src/lib/*/guide.ts"
---

# Lessons and how to play, for any game

**No answer is typed by hand.** A course and a guide state the rule, and the game's own rule helpers work out the answers and the sums, so a wrong one fails as it loads or in the tests.

## Lessons (`lib/learn/`, a game's `course.ts`)

- A `Course` has levels of steps: info, choice or number, each with an optional `figure` (a component of the game) and, at the end, a practice game with hints.
- `cards("7o 12e J1")` writes cards; `answer` finds the one right option, and throws if there is none or several.
- `courseProblems` (`check.ts`) is in every course's test.
- Progress is per game, in this browser (`learn:<game>`).
- The solitario's lessons are real deals on its own table (`solitario/lessons.ts`, `coach.ts`), on the same path and progress: a `LearnPath` is all that `CourseMap` needs.
- Truco keeps its own path (`tutorial.md`), on the same screens.
- A game too simple for lessons has `lessons: false` in its entry.

## How to play (`lib/guide/`, a game's `guide.ts`)

- One page, in the table's menu and at `/<game>/rules`: the controls, a few examples with pictures, and the whole reglamento.
- Truco's is `lib/tutorial/guide.ts`, drawn by `HowToPlay`. `guides.test.ts` checks them all.
