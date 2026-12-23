---
paths:
  - "experiments/**"
  - "docs/experiments.md"
  - "backend/app/routers/analytics.py"
---

# Offline experiments

- **Experiments** (`experiments/`) compute analytical tables offline with the engine and write them to the app's database (SQLite, or `DATABASE_URL`);
  the API only reads them. `experiments/win_rates.py`: hand strength for pica-pica (exact) and redonda (3 v 3, Monte Carlo), compressed to what decides each canto with local bots: envido by tanto, truco by the hand's truco ranks (502 patterns) and the card order every player uses;
  each row has the win rate at every seat from the mano and their mean (`strength`).
  About 4k rows in the `win_rate` table behind `GET /api/analytics/win-rates`.
  Its tests live in `backend/tests/` (`pythonpath` includes the repo root).
