---
paths:
  - "experiments/**"
  - "docs/experiments.md"
  - "backend/app/routers/analytics.py"
---

# Offline experiments

`experiments/` works things out with the engine, away from the app. What each script does and how to run it: `docs/experiments.md`.

- `win_rates.py` writes the `win_rate` table, and the API only reads it. A run replaces an experiment's rows (format, canto and policy).
- Pica-pica rows are exact. Redonda rows are a seeded Monte Carlo.
- A row is what decides a canto: envido by tanto, truco by the hand's truco ranks and the card order every player uses (`policy`). `by_seat` counts from the mano, and `strength` is its mean.
- The tests are in `backend/tests/` (`pythonpath` includes the root).
