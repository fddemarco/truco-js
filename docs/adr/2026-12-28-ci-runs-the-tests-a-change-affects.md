# CI runs the tests a change affects, and a release runs them all

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Every pull request and every merge to `main` ran the whole suite: 2,552 backend tests and 232 frontend test files, 4 to 6 minutes each time, with some 40 merges in two days.
Most of it had nothing to do with the change: 32 of the last 45 merges touched no file of the backend, whose tests are the slowest part.

A test can also fail by chance. Of 13 failed runs whose tests could be traced, 5 failed in a test that the change couldn't reach, and 2 because `main` was already broken.

`production`'s ruleset asked for `ci.yml`'s checks when it was written. Today it only asks for `Release tag`.

## Decision

- `tools/affected.py` compares a change with its base and picks the tests that can reach it. `ci.yml` runs those, on pull requests and on `main`.
  - **Backend:** it reads the imports of each test. A game's tests need their game and what every game shares. Tests that go over the catalogue need every game.
  - **Frontend:** `vitest related`, which follows Vite's own module graph, plus the tests that read files from the disk.
  - **When it can't tell, everything runs:** the lockfiles, the configuration, a migration, `conftest.py`, the workflow or the script itself.
- The linters, the type checks and the build stay whole. The frontend's are skipped when nothing that the frontend is made of changed.
- On `main` the base is the last commit that passed, not the last push. A failure stays red until it is fixed, and what a cancelled run left untested is tested by the next.
- A version tag runs the whole suite (`release.yml` calls `ci.yml`). `Release tag`, the check that `production` asks for, passes only if all of it did. Running `Checks` by hand runs it all too.
- The coverage floors are checked only when everything runs: a part of the suite covers a part of the code.

## Options considered

- **Path filters in the workflow** (`paths:`, one job per folder): nothing to write, but it only tells the backend from the frontend, and a list of folders per game would be one more list to keep.
- **pytest-testmon:** it records what each test runs, so it is finer. It needs its database kept between runs in CI's cache, and an old or a lost one means running everything. It doesn't see data files or other processes.
- **Nx, Turborepo or Bazel:** they work by package, and each side here is one package. Splitting the app into packages is far more than the time it saves.
- **Everything on `main`, a part on pull requests:** `main` would find what the script misses sooner. Franco asked for the whole suite at releases only, and `main` has as many runs as pull requests.

## Consequences

- Over the last 45 merges, the backend would have run about 27% of its test time, and the frontend about half of its test files. A change to one game runs about 15% of the backend's.
- The frontend saves less because the texts (`messages/`) reach more than half of its tests, and most changes touch them.
- Every test of the backend was run while recording which modules it executed, and the script had picked all of them but one: truco's entry, which gives its path to the app as it starts. The tests that go over the catalogue cover it.
- In the 13 failed runs, it picked every failure that the change had caused.
- A test can still need something that no import shows. `tools/affected.py`'s header says how to make it seen. What slips by is found at the next release, which it stops.
- Coverage can also fall below its floor unseen until a release. Run `make coverage`, or `Checks` by hand on `main`, before tagging.
- A release takes about 5 minutes more, and a test that fails by chance stops it: re-run the failed jobs.
