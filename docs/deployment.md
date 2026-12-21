# Deployment

The app runs on free tiers. The database is **Neon** Postgres. **Vercel** serves both the SPA (static files) and the API (FastAPI as a Python function). Since Vercel's free plan has no password protection, the app has its own password gate.

```
browser ──▶ Vercel ─┬─ /*      service "frontend": static SPA (frontend/build)
                    └─ /api/*  service "backend": FastAPI (backend/app/main.py) ──▶ Neon Postgres
```

`vercel.json` holds the Vercel side, as one project with two [services](https://vercel.com/docs/services):

- `frontend`: root `frontend/`, `pnpm vosk-model && pnpm build` to `build/` (the first fetches the speech model for the `/lab/voz` experiment, about 40 MB, and never fails the build; `pnpm build` also fetches Pyodide's pydantic wheels from PyPI for offline games, see `frontend/CLAUDE.md`), and its own rewrite so client routes fall back to `index.html`;
- `backend`: root `backend/`, the FastAPI preset with `app.main:app` as the entrypoint (30 s max per request);
- the top-level rewrites: `/api/*` goes to `backend`, which sees the full path (`/api/...`, as FastAPI mounts it), and everything else goes to `frontend`. Both are public, and neither calls the other server-side. The frontend declares one service binding, `BACKEND_URL`, used only by `vercel dev`: there the Vite dev server receives `/api` requests and proxies them to the backend's port;
- the headers: `/avatars/*` and `/cards/*` are cached for a year. Their URLs carry a hash of the art (`?v=`), so new art from `pnpm import-art` reaches players on the next deploy.

Python dependencies come from `backend/pyproject.toml` and `backend/uv.lock`, and the Python version from `backend/.python-version`.

The API is stateless (see `backend/CLAUDE.md`). Nothing is kept in memory between requests, and clients poll, so each request can run on a fresh serverless instance.

## 1. Database (Neon)

The repo is linked to the Neon project through `.neon`, which is gitignored. `neon.ts` declares what the project needs: Postgres only, which every Neon branch already has, plus a policy that makes new branches expire after 7 days.

```sh
pnpm add -g neon@latest   # the Neon CLI
neon login                # in WSL, open the printed URL in the Windows browser if none opens
neon deploy               # applies neon.ts and writes the branch's env vars to .env.local
```

`.env.local` gets the branch's `DATABASE_URL`. The app doesn't read that file, so `make dev` keeps using local SQLite. The file only gives you the connection string.

**Use the pooled connection string** for Vercel. Its host contains `-pooler`. You can also find it in the Neon console under **Connect**, with connection pooling on. Serverless functions open a connection per request, and the pooler absorbs that.

The schema is versioned with Alembic migrations (`backend/migrations/`). Every production build on Vercel applies them before the new code goes live (section 6). The app itself never changes the Postgres schema. To set up a new branch by hand:

```sh
DATABASE_URL='<the URL>' make migrate
```

The analytics tables (`GET /api/analytics/win-rates`) are filled by an experiment, not by the app. Load them once into the branch the deploy uses, and again after the engine or the bots' card play changes:

```sh
DATABASE_URL='<the pooled URL>' make win-rates   # about 10 minutes; replaces the previous results
```

## 2. Hosting (Vercel)

1. **Import the repo** in Vercel (Add New → Project). Keep the repo root as the root directory: `vercel.json` sets everything else.
2. **Add the environment variables** in Settings → Environment Variables, for both **Preview** and **Production**:

   | Variable          | Value                                                                                                                                                                   |
   | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `DATABASE_URL`    | Neon's pooled connection string for the `production` branch. `postgres://` URLs work as they are.                                                                       |
   | `STATE_KEY`       | `openssl rand -base64 32`. It signs the game state stored in the database, and the API won't start without it. A new key drops the running games and logs everyone out. |
   | `ACCESS_PASSWORD` | The one password players enter (see below).                                                                                                                             |
   | `LOG_FILE`        | `false` (the function's filesystem is read-only).                                                                                                                       |
   | `LOG_FORMAT`      | `json`.                                                                                                                                                                 |

3. **Deploy:** Vercel's GitHub integration deploys (section 6):
   - Every push to a branch, and so every pull request, gets a **preview** deployment with its own URL, linked from the PR.
   - A push to `main` deploys **production**, after running the migrations.
   - With the Vercel CLI: `vercel deploy` makes a preview, and `vercel deploy --prod` deploys production. `vercel dev` runs both services together locally.
4. **Check it:**
   - `https://<deployment>/api/health` returns `{"status": "ok"}`.
   - `https://<deployment>/api/docs` shows the API's Swagger UI (see [api.md](api.md)).
   - Opening the site shows the password screen.
   - After the password, create a game against bots.

Environment variable changes only apply to new deployments, so redeploy after changing one.

## 3. Access: the password gate

With `ACCESS_PASSWORD` set:

- the API answers `401 access_required` to everything except `/api/health` and `/api/access`;
- the browser enters the password on the password screen (`POST /api/access`), which sets an HttpOnly cookie for 30 days;
- password attempts are limited to 10 per 10 minutes per address.

Changing `ACCESS_PASSWORD` (or `STATE_KEY`) logs everyone out. If it's unset, there is no gate, which is how local dev runs.

The static SPA itself loads for anyone, but it can't do anything without the API. The gate covers previews and production alike. Vercel's own options were left out on purpose:

- Password Protection isn't on the free plan.
- Vercel Authentication lets in only Vercel users you invite.

Real accounts can replace the gate later. The code is in `backend/app/access.py`.

## 4. Testing against Postgres

The test suite **drops its tables**, so never point it at `production`. Use a throwaway branch instead:

```sh
neon checkout dev --create        # a branch of production, expires in 7 days
cd backend && TEST_DATABASE_URL='<dev branch pooled URL>' uv run pytest
```

To run the whole app locally on that branch:

```sh
DATABASE_URL='<dev URL>' STATE_KEY="$(openssl rand -base64 32)" ACCESS_PASSWORD=test make dev
```

## 5. Logs

On Vercel, the API logs JSON lines to stdout. Read them in the project's **Logs** tab, filtering by `request_id` or `game_id`.

The free plan keeps them only for a short time, so look soon after a problem. Locally, logs go to `data/logs/app.jsonl` (see `backend/CLAUDE.md`).

## 6. Deploys and migrations (Vercel + GitHub)

Vercel deploys from GitHub on its own. GitHub Actions only runs the checks and holds no credentials.

```
push to a branch / PR ─▶ Vercel preview     (no migrations)
push to main          ─▶ Vercel production: build ─▶ alembic upgrade ─▶ live
every PR and main     ─▶ GitHub Actions ci.yml: ruff, pyright, pytest + coverage (migrations too), svelte-check, prettier, vitest + coverage, build, `make gen-api` drift
lockfile PRs, main,   ─▶ GitHub Actions audit.yml: pip-audit (locked runtime packages), pnpm audit --prod (high and critical)
  every Monday
```

### Connect the repository (once)

1. In the Vercel project: **Settings → Git → Connect Git Repository**, pick GitHub and `fddemarco/truco-js`. Install the Vercel GitHub app on the repository when asked.
2. **Settings → Git:** keep the production branch as `main`.
3. **Settings → Deployment Protection:** keep Vercel Authentication off. The app has its own password gate (section 3).
4. Optional: in **Settings → Deployment Checks**, require the GitHub checks (`ci.yml`), so production waits for them. Without it, Vercel deploys `main` while the checks are still running.
5. Push to `main` (or redeploy the latest deployment) and check `https://<domain>/api/health`.

### Database migrations

The `backend` service's build command (`vercel.json`) is `backend/vercel-build.sh`:

- In a **production** build (`VERCEL_ENV=production`), it runs `python -m app.db migrate` against the `DATABASE_URL` Vercel holds. A failed migration fails the build, so the deployment never goes live, and the previous one keeps serving.
- **Preview** builds don't migrate, because previews use the production database. A preview of a branch with a new migration runs its code on the old schema, so try such a change locally or on a Neon branch (section 4), not on its preview.

The first production build after Alembic adopts the database: the baseline revision (`0001`) keeps every existing table and row, adds what's missing, and records the revision in `alembic_version`.

To change the schema:

```sh
# 1. change the models in backend/app/models.py
make migration m="add bot elo"     # writes backend/migrations/versions/<rev>_add_bot_elo.py
# 2. review it (autogenerate misses renames, and data changes are yours to write)
make migrate                       # applies it to the local SQLite (make dev does too)
make test                          # fails if the models and the migrations disagree
```

The old deployment keeps serving until the new one is live, so for a moment the old code runs on the new schema. Keep each migration compatible with the code before it: add a column as nullable or with a default, and drop or rename in a later deploy, once nothing reads the old one.

## 7. Capacity and going public

The free plans, not the design, decide how much the app can host. Each table is its own row, saves can't overwrite each other (optimistic `revision`), and connections go through Neon's pooler, so many tables can run at once. What runs out is the monthly quota. These figures were checked in December 2026 ([Neon free plan](https://neon.com/docs/introduction/free-plan), [Vercel Hobby](https://vercel.com/docs/plans/hobby)):

| Plan         | Quota                                                                            | What happens at the limit                                                                          |
| ------------ | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Neon free    | 100 CU-hours of compute, 5 GB of network transfer, 1 GB of storage a month       | Compute or transfer used up: the database is suspended until next month. Storage full: writes fail |
| Vercel Hobby | 1,000,000 function calls, 4 hours of active CPU a month; non-commercial use only | The feature stops until 30 days have passed                                                        |

**What a table costs.** Only online games reach the server: a game where every person plays on one device runs in the browser. Each online player polls once a second, so a full 3 v 3 table makes about 21,600 requests an hour, and Vercel's quota is about 46 such table-hours a month. Loading a table reads its pickled state, which measured 8 to 36 KB over a 3 v 3 mano. Before conditional polls, that came to roughly 0.5 GB of Neon transfer per table-hour, or about 10 table-hours a month. Now an unchanged table answers 304 after reading two small columns, and each player makes one full poll every 4 s, which cuts that transfer by roughly three quarters. Every poll still counts as a Vercel call.

**Protections against abuse:**

- Creating games, training records and password attempts are rate limited per address (`backend/app/ratelimit.py`).
- One address may have 3 games open at once (unfinished and played in the last 10 minutes). Players on one network (a club's Wi-Fi) share an address, so they share that limit.
- An online game whose seats don't fill within 5 minutes is deleted, and its lobby counts down to that.
- At most 500 unfinished games exist at once. Idle games are deleted after 6 hours, finished ones after 1.
- Bots aren't stored on the server. Saved bots were removed because anyone could create them and they never expired.
- Every `/api/` request is rate limited per IP at Vercel's edge, before it reaches the function, and non-browser clients are challenged (see the firewall settings below). The password gate (section 3) still keeps strangers out.

**Vercel Firewall settings.** They live only in the dashboard (Project → Firewall), so they're written down here. Requests the firewall stops never start a function, never touch Neon, and don't count as CDN requests or data transfer ([WAF usage and pricing](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing)). The reasons are in [ADR 0004](adr/0004-edge-rate-limit-and-bot-protection.md).

| Setting                         | Value                                                                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bot Management → Bot Protection | **Challenge**: clients that don't behave like a browser get a JavaScript challenge. Verified bots (search engines, monitors) pass                               |
| Bot Management → AI Bots        | On (Deny for some categories, Allow for others)                                                                                                                 |
| Custom rule `API rate limit`    | If Request Path **starts with** `/api/` → **Rate Limit**, Fixed Window, **60 s**, **600** requests, key **IP Address** only, action **Too Many Requests (429)** |
| BotID                           | Not set up: its check runs only in JavaScript servers, and Hobby gets only the Basic level                                                                      |

Why 600 a minute: each player's browser polls once a second (60 a minute), bots played from the host's browser call the API only on their own turn, and offline games don't call it. Six players on one Wi-Fi stay near 400 a minute, while a looping script is cut off within a minute. Don't key the rule on JA4 Digest: every copy of one browser version shares that fingerprint. Hobby allows 3 custom rules, one of them a rate limit, and 1,000,000 rate-limited requests a month ([rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)).

To check them, play an online game and open Firewall → Traffic filtered by the rule: nothing should be blocked. If players get stuck, set the rule's action, or Bot Protection, to **Log** and publish.

**Options that were considered:**

- **Conditional polls** (built): the standard HTTP way to make polling cheap. Both [GitHub's API](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) and [GitLab](https://docs.gitlab.com/development/polling/) recommend it. GitLab keeps its tags in Redis; here they are `view_rev` and `wake_at` on the game's row (`backend/CLAUDE.md`).
- **WebSockets or server-sent events** (not built): Vercel functions can hold WebSockets with Fluid compute, but each connection is pinned to one instance. Players on different instances would need a shared pub/sub service (Redis or a hosted realtime provider) to hear each other's moves. A stream also keeps a function running for the whole game. Real push means adding such a service, or an always-on server elsewhere.
- **Peer to peer** (not built): the browser can already run the whole engine (offline games), so the host's browser could referee over WebRTC. The game would end when the host's phone locks or the host leaves. The host's browser would hold every player's cards, so the host could cheat, which rules it out for tournaments. Some networks also need a paid relay server to connect.

## Troubleshooting

- **The API fails at startup with "STATE_KEY must be set":** `STATE_KEY` is missing for that environment. Preview and Production each need their own copy.
- **Requests answer 429, or `curl` gets a challenge page:** that's the Vercel Firewall (section 7), not the app. A browser over 600 API requests a minute is limited until the minute ends. Scripts are challenged by Bot Protection: run them against a preview with it off, or locally.
- **Everything answers 401:** the browser hasn't entered the password, or the password or `STATE_KEY` changed. Reload the page to get the password screen.
- **Connection errors under load:** check that `DATABASE_URL` is the pooled (`-pooler`) one.
- **A production build fails in `vercel-build.sh`:** a migration failed, and the build log has its error. Nothing went live. Fix the migration and push again. "DATABASE_URL is not set" means the variable is missing for Production.
- **`db.schema_behind` in the logs:** the deployment's code expects a newer schema than the database has. That's expected on a preview of a branch with a new migration. On production, run `DATABASE_URL=<URL> make migrate`.
- **A preview shows the Vercel login:** Vercel Authentication is on. Turn it off under Settings → Deployment Protection.
- **A deploy fails on Python dependencies:** `backend/uv.lock` is out of date with `pyproject.toml`. Run `cd backend && uv lock` and commit it.
