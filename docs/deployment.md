# Deployment

The app runs on free tiers. The database is **Neon** Postgres. **Vercel** serves both the SPA (static files) and the API (FastAPI as a Python function). It asks for a Vercel login (section 3).

```
browser ──▶ Vercel ─┬─ /*      service "frontend": static SPA (frontend/build)
                    └─ /api/*  service "backend": FastAPI (backend/app/main.py) ──▶ Neon Postgres
```

`vercel.json` holds the Vercel side, as one project with two [services](https://vercel.com/docs/services):

- `frontend`: root `frontend/`, `pnpm vosk-model && pnpm build` to `build/` (the first fetches the speech model for the `/lab/voz` experiment, about 40 MB, and never fails the build; `pnpm build` also makes the snapshot offline games start from, see `frontend/CLAUDE.md`), and its own rewrite so client routes fall back to `index.html`;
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

   | Variable       | Value                                                                                                                                             |
   | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `DATABASE_URL` | Neon's pooled connection string for the `production` branch. `postgres://` URLs work as they are.                                                 |
   | `STATE_KEY`    | `openssl rand -base64 32`. It signs the game state stored in the database, and the API won't start without it. A new key drops the running games. |
   | `LOG_FILE`     | `false` (the function's filesystem is read-only).                                                                                                 |
   | `LOG_FORMAT`   | `json`.                                                                                                                                           |

3. **Deploy:** push a version tag (section 6). Nothing else deploys: neither pull requests nor merges to `main`.
   - For a **preview** of a branch, run `vercel deploy` from a checkout of it, with the Vercel CLI. It uploads the source, which the Hobby plan [limits to 100 MB](https://vercel.com/docs/limits#static-file-uploads) (it was 86 MB in December 2026).
   - `vercel dev` runs both services together locally.
4. **Check it:**
   - `https://<deployment>/api/health` returns `{"status": "ok"}`.
   - `https://<deployment>/api/docs` shows the API's Swagger UI (see [api.md](api.md)).
   - Opening the site shows the games hub. Create a game against bots.

Environment variable changes only apply to new deployments, so redeploy after changing one.

## 3. Access and publishing

### Who can open the site

The site is where the app's makers try what is coming, so it is private ([decision record](adr/2026-12-26-the-website-is-private.md)). In Vercel, **Settings → Deployment Protection → Vercel Authentication**, choose **All Deployments**. Then check it in a private window: the production domain has to ask for a login.

- Who has no access to the Vercel project can't open the site, nor an online room's link. On the Hobby plan, look at how many people you can invite.
- Standard Protection isn't enough: it leaves the production domain open.
- Previews share production's database, so never turn the protection off for them.

If the site opens to everyone again, what protects the free quotas is the Vercel Firewall and the app's own limits (section 7). In an emergency, turn on **Attack Mode** in Vercel (Firewall), or block the address there.

### Let /dev publish (once)

**Publicar**, in `/dev`, opens a pull request as whoever signs in with GitHub ([decision record](adr/2026-12-26-dev-publishes-with-a-pull-request.md)). It needs a GitHub App, made by the repository's owner:

1. GitHub → **Settings → Developer settings → GitHub Apps → New GitHub App**:
   - **Homepage URL:** the site's. **Callback URL:** `https://<domain>/dev`, exactly.
   - **Webhook → Active:** off.
   - **Repository permissions:** Contents and Pull requests, both **Read and write**. Nothing else.
   - **Where can this GitHub App be installed:** only on this account.
2. **Generate a new client secret**, and copy it with the **Client ID**. It needs no private key.
3. **Install App**, on `truco-js` only.
4. In Vercel, add `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` for Production, and release a version.

To try it locally, make another app with `http://localhost:5173/dev` as its callback, and put both values in `.env`.

## 4. Testing against Postgres

The test suite **drops its tables**, so never point it at `production`. Use a throwaway branch instead:

```sh
neon checkout dev --create        # a branch of production, expires in 7 days
cd backend && TEST_DATABASE_URL='<dev branch pooled URL>' uv run pytest
```

To run the whole app locally on that branch:

```sh
DATABASE_URL='<dev URL>' STATE_KEY="$(openssl rand -base64 32)" make dev
```

## 5. Logs

On Vercel, the API logs JSON lines to stdout. Read them in the project's **Logs** tab, filtering by `request_id` or `game_id`.

The free plan keeps them only for a short time, so look soon after a problem. Locally, logs go to `data/logs/app.jsonl` (see `backend/CLAUDE.md`).

## 6. Deploys and migrations (Vercel + GitHub)

Only a version tag deploys. The reasons are in [this decision record](adr/2026-12-23-deploy-on-version-tags.md).

```
tag v* on main        ─▶ GitHub Actions release.yml: moves the branch `production` to the tag's commit
push to production    ─▶ Vercel production: build ─▶ alembic upgrade ─▶ live
any other push        ─▶ no deploy
every PR and main     ─▶ GitHub Actions ci.yml: ruff, pyright, pytest + coverage on every core (migrations too), svelte-check, prettier, vitest + coverage, build
lockfile PRs, main,   ─▶ GitHub Actions audit.yml: pip-audit (locked runtime packages), pnpm audit --prod (high and critical)
  every Monday
```

### Release a version

```sh
git fetch origin
git tag v1.4.0 origin/main
git push origin v1.4.0
```

Or on GitHub, from a phone too: **Releases → Draft a new release**, type a new tag, keep `main` as the target and publish.

The **Release** workflow then moves `production`, and the deployment appears in Vercel. The tag must start with `v` (or `V`), sit on a commit of `main`, and be newer than what is live: the workflow refuses anything else. The branch's ruleset also refuses a commit whose checks (`ci.yml`) haven't passed. If you tagged too early, wait for them and re-run the failed job.

To go back, use **Instant Rollback** in Vercel (on Hobby, to the previous deployment only), not an old tag: an old build can't migrate a newer database. After a rollback, Vercel stops putting new releases live until you [undo it](https://vercel.com/docs/instant-rollback#undo-a-rollback): once the fixed version is built, promote it from the production tile's **Manage** button.

### Connect the repository (once)

1. In the Vercel project: **Settings → Git → Connect Git Repository**, pick GitHub and `fddemarco/truco-js`. Install the Vercel GitHub app on the repository when asked.
2. Create the branch `production` from `main` on GitHub, then set it as the production branch: **Settings → Environments → Production → Branch Tracking**. While that says `main`, a release only makes a preview.
3. **Settings → Deployment Protection:** Vercel Authentication on **All Deployments** (section 3).
4. Optional: in **Settings → Deployment Checks**, require the GitHub checks (`ci.yml`), so production waits for them. Without it, a version tagged right after a merge deploys while the checks are still running.
5. Release a version and check `https://<domain>/api/health`.

### Protect the production branch (once)

A ruleset makes a release the only way to move `production`, for the repository's admin too. The reasons are in [this decision record](adr/2026-12-23-production-takes-only-released-commits.md).

In GitHub, **Settings → Rules → Rulesets → New branch ruleset**:

1. Name it `production`, set **Enforcement status** to Active, and leave the **bypass list** empty.
2. **Target branches → Include by pattern:** `production`.
3. Keep **Restrict deletions** and **Block force pushes** on.
4. Turn on **Require status checks to pass**, leave "Require branches to be up to date before merging" off, and add these three, each with **GitHub Actions** as its source:
   - `Release tag`
   - `Backend (ruff, pyright, pytest + coverage)`
   - `Frontend (svelte-check, prettier, vitest + coverage, build)`

Leave **Restrict updates** and **Require a pull request before merging** off: they would stop the workflow too. The checks are matched by name, so renaming a job in `ci.yml` or `release.yml` means changing it here.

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

The old deployment keeps serving until the new one is live, so for a moment the old code runs on the new schema. Keep each migration compatible with the release before it: add a column as nullable or with a default, and drop or rename in a later release, once nothing reads the old one. A release takes every migration merged since the last one, so two pull requests in the same release are not enough.

## 7. Capacity and going public

The free plans, not the design, decide how much the app can host. Each table is its own row, saves can't overwrite each other (optimistic `revision`), and connections go through Neon's pooler, so many tables can run at once. What runs out is the monthly quota. These figures were checked in December 2026 ([Neon free plan](https://neon.com/docs/introduction/free-plan), [Vercel Hobby](https://vercel.com/docs/plans/hobby)):

| Plan         | Quota                                                                            | What happens at the limit                                                                          |
| ------------ | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Neon free    | 100 CU-hours of compute, 5 GB of network transfer, 1 GB of storage a month       | Compute or transfer used up: the database is suspended until next month. Storage full: writes fail |
| Vercel Hobby | 1,000,000 function calls, 4 hours of active CPU a month; non-commercial use only | The feature stops until 30 days have passed                                                        |

**What a table costs.** Only online games reach the server: a game where every person plays on one device runs in the browser. Each online player polls every 2 seconds, so a full 3 v 3 table of people makes about 10,800 requests an hour, and Vercel's quota is about 92 such table-hours a month. Bots played from the host's browser add between one and two requests per move, on the host's side only ([ADR 0008](adr/0008-fewer-requests-per-table.md)). Loading a table reads its pickled state, which measured 8 to 36 KB over a 3 v 3 mano. Before conditional polls, that came to roughly 0.5 GB of Neon transfer per table-hour, or about 10 table-hours a month. Now an unchanged table answers 304 after reading two small columns, and each player makes one full poll every 6 s, which cuts that transfer by more than three quarters. Every poll still counts as a Vercel call.

**Protections against abuse:**

- Creating games and training records are rate limited per address (`backend/app/ratelimit.py`).
- One address may have 3 games open at once (unfinished and played in the last 10 minutes). Players on one network (a club's Wi-Fi) share an address, so they share that limit.
- An online game or truco room that hasn't started 5 minutes after it was created is deleted, and its screen counts down to that.
- At most 500 unfinished games exist at once. Idle games are deleted after 6 hours, finished ones after 1.
- Bots aren't stored on the server. Saved bots were removed because anyone could create them and they never expired.
- Every `/api/` request is rate limited per IP at Vercel's edge, before it reaches the function, and non-browser clients are challenged (see the firewall settings below).

**Vercel Firewall settings.** They live only in the dashboard (Project → Firewall), so they're written down here. Requests the firewall stops never start a function, never touch Neon, and don't count as CDN requests or data transfer ([WAF usage and pricing](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing)). The reasons are in [ADR 0004](adr/0004-edge-rate-limit-and-bot-protection.md).

| Setting                         | Value                                                                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bot Management → Bot Protection | **Challenge**: clients that don't behave like a browser get a JavaScript challenge. Verified bots (search engines, monitors) pass                               |
| Bot Management → AI Bots        | On (Deny for some categories, Allow for others)                                                                                                                 |
| Custom rule `API rate limit`    | If Request Path **starts with** `/api/` → **Rate Limit**, Fixed Window, **60 s**, **600** requests, key **IP Address** only, action **Too Many Requests (429)** |
| BotID                           | Not set up: its check runs only in JavaScript servers, and Hobby gets only the Basic level                                                                      |

Why 600 a minute: each player's browser polls every 2 seconds (30 a minute; once a second in chancho va), bots played from the host's browser call the API only on their own turn, and offline games don't call it. Six players on one Wi-Fi stay well under it (near 400 a minute in chancho va), while a looping script is cut off within a minute. Don't key the rule on JA4 Digest: every copy of one browser version shares that fingerprint. Hobby allows 3 custom rules, one of them a rate limit, and 1,000,000 rate-limited requests a month ([rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)).

To check them, play an online game and open Firewall → Traffic filtered by the rule: nothing should be blocked. If players get stuck, set the rule's action, or Bot Protection, to **Log** and publish.

**Options that were considered:**

- **Conditional polls** (built): the standard HTTP way to make polling cheap. Both [GitHub's API](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) and [GitLab](https://docs.gitlab.com/development/polling/) recommend it. GitLab keeps its tags in Redis; here they are `view_rev` and `wake_at` on the game's row (`backend/CLAUDE.md`).
- **WebSockets or server-sent events** (not built): Vercel functions can hold WebSockets with Fluid compute, but each connection is pinned to one instance. Players on different instances would need a shared pub/sub service (Redis or a hosted realtime provider) to hear each other's moves. A stream also keeps a function running for the whole game. Real push means adding such a service, or an always-on server elsewhere.
- **Peer to peer** (not built): the browser can already run the whole engine (offline games), so the host's browser could referee over WebRTC. The game would end when the host's phone locks or the host leaves. The host's browser would hold every player's cards, so the host could cheat, which rules it out for tournaments. Some networks also need a paid relay server to connect.

## Troubleshooting

- **The API fails at startup with "STATE_KEY must be set":** `STATE_KEY` is missing for that environment. Preview and Production each need their own copy.
- **Requests answer 429, or `curl` gets a challenge page:** that's the Vercel Firewall (section 7), not the app. A browser over 600 API requests a minute is limited until the minute ends. Scripts are challenged by Bot Protection: run them against a preview with it off, or locally.
- **Connection errors under load:** check that `DATABASE_URL` is the pooled (`-pooler`) one.
- **A production build fails in `vercel-build.sh`:** a migration failed, and the build log has its error. Nothing went live. Fix the migration, merge it and tag a new version. "DATABASE_URL is not set" means the variable is missing for Production.
- **A tag didn't deploy:** open its run of the **Release** workflow in GitHub's Actions tab.
  - There is no run: the tag doesn't start with `v` or `V`. Make a new one.
  - There is no run: the tag starts with a capital `V` (phones write it), and only a lowercase `v` counts. Tag again with a new version.
  - "is not on main", or a rejected push that isn't a fast-forward: tag a commit of `main` newer than what is live.
  - "Required status check ... is expected" or "is failing": the commit's checks haven't passed. Wait for them, or re-run them if they were cancelled, then re-run the failed job.
  - "refusing to allow a GitHub App to create or update workflow": GitHub can stop a workflow's token from moving a branch over commits that change `.github/workflows/`. Move it yourself: `git push origin 'v1.4.0^{commit}:refs/heads/production'`.
  - The run passed, but Vercel made a preview: the production branch in Vercel isn't `production` (section 6).
- **`db.schema_behind` in the logs:** the deployment's code expects a newer schema than the database has. That's expected on a preview of a branch with a new migration. On production, run `DATABASE_URL=<URL> make migrate`.
- **An installed app keeps its old icon:** Chrome on Android offers a new one under its three-dot menu (**Review app update**) after the app is opened with the new version live. It notices only when the icon's address changes, which `pnpm gen-cards` takes care of. If it isn't there, or on an iPhone, remove the app and add it to the home screen again.
- **A preview shows the Vercel login:** that's expected (section 3). Log in with an account that has access to the project. If the production domain shows it, Deployment Protection is on All Deployments: set it back to Standard Protection.
- **A deploy fails on Python dependencies:** `backend/uv.lock` is out of date with `pyproject.toml`. Run `cd backend && uv lock` and commit it.
