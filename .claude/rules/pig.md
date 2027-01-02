---
paths:
  - "backend/app/pig/**"
  - "backend/app/games/pig/**"
  - "backend/app/routers/pig.py"
  - "backend/tests/pig/**"
  - "backend/tests/test_pig_api.py"
  - "docs/api/pig.md"
  - "frontend/src/lib/pig/**"
  - "frontend/src/routes/pig/**"
  - "docs/rulebook-pig.md"
---

# Pig

Rules: `docs/rulebook-pig.md` (V1-V8). There is no official rulebook: it writes down the common rules and cites its sources.

- 3 to 6 players, each online person on their own device. Options: elimination and `assisted`. Offline too. No browser bots or lab.
- Everyone passes a card at once, and whoever gathers four puts a hand down: a race.

## The race, on an API with no clock

- The session keeps when each bot will put its hand down (`pending`), and applies those times when a request comes after them.
- While it runs, `deal_at` is its deadline (5 s, V6.3), so clients ask right then.
- **A person's follow counts from when their browser first showed the first hand** (`reaction_ms`, 150 ms at least), so polls and the network don't count.
- Clients poll every second here.
- A bot holding four shows as having chosen, so the view tells nothing.

## Code

- `app/pig/game.py`: `Round.plant(seat, at)` takes explicit times, and `resolve(now)` ends the round. `bots.py` draws a delay per level.
- `PigTable.svelte`: tap a card to pass it, tap another to change it. Keys 1 to 4, and space for the hand.
- A move that the race made stale is refused quietly, and the table catches up.
- `rules.ts` works out the lessons' answers.
