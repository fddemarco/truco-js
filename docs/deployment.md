# Deployment

The app runs on free tiers. The database is **Neon** Postgres. **Vercel** serves both the SPA (static files) and the API (FastAPI as a Python function). Since Vercel's free plan has no password protection, the app has its own password gate.

```
browser ──▶ Vercel ─┬─ /*      service "frontend": static SPA (frontend/build)
                    └─ /api/*  service "backend": FastAPI (backend/app/main.py) ──▶ Neon Postgres
```

`vercel.json` holds the Vercel side, as one project with two [services](https://vercel.com/docs/services):
- `frontend`: root `frontend/`, `pnpm vosk-model && pnpm build` to `build/` (the first fetches the speech model for the `/lab/voz` experiment, about 40 MB, and never fails the build), and its own rewrite so client routes fall back to `index.html`;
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

Tables are created on the first request, and there are no migrations:
- A new nullable column, or a NOT NULL one with a constant default, is added automatically.
- Any other schema change needs the table dropped. Locally, `make clean` does that.

The analytics tables (`GET /api/analytics/win-rates`) are filled by an experiment, not by the app. Load them once into the branch the deploy uses, and again after the engine or the bots' card play changes:

```sh
DATABASE_URL='<the pooled URL>' make win-rates   # about 10 minutes; replaces the previous results
```

## 2. Hosting (Vercel)

1. **Import the repo** in Vercel (Add New → Project). Keep the repo root as the root directory: `vercel.json` sets everything else.
2. **Add the environment variables** in Settings → Environment Variables, for both **Preview** and **Production**:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Neon's pooled connection string for the `production` branch. `postgres://` URLs work as they are. |
   | `STATE_KEY` | `openssl rand -base64 32`. It signs the game state stored in the database, and the API won't start without it. A new key drops the running games and logs everyone out. |
   | `ACCESS_PASSWORD` | The one password players enter (see below). |
   | `LOG_FILE` | `false` (the function's filesystem is read-only). Managed by Terraform once CI/CD is set up (section 6). |
   | `LOG_FORMAT` | `json`. Managed by Terraform once CI/CD is set up (section 6). |

3. **Deploy:** GitHub Actions deploys, once CI/CD is set up (section 6):
   - Every pull request gets a **preview** deployment with its own URL, linked from the PR.
   - A push to `main` deploys **production**.
   - Before section 6, Vercel's Git integration does the same on every push.
   - With the Vercel CLI: `vercel deploy` makes a preview, and `vercel deploy --prod` deploys production. `vercel dev` runs both services together locally.
4. **Check it:**
   - `https://<deployment>/api/health` returns `{"status": "ok"}`.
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

## 6. CI/CD (GitHub Actions, OIDC, Terraform)

No long-lived credential is stored anywhere: every job exchanges its GitHub OIDC token for a short-lived one.

```
pull request ─▶ deploy.yml: checks (ci.yml) ─▶ Vercel preview  ─▶ smoke test /api/health
push to main ─▶ deploy.yml: checks (ci.yml) ─▶ Vercel production ─▶ smoke test /api/health
push to main (infra/vercel/**) ─▶ infra.yml: terraform plan ─▶ approval ─▶ terraform apply
```

| Workflow | What it does | Credentials |
|---|---|---|
| `ci.yml` | ruff, pytest, svelte-check, prettier, vitest, `pnpm build`, `make gen-api` drift, `terraform fmt`/`validate` | none |
| `deploy.yml` | runs `ci.yml`, then `vercel deploy` (`--prod` on `main`) and a smoke test | Vercel, by OIDC (`vercel/authenticate-cli-action`) |
| `infra.yml` | `terraform plan` of `infra/vercel`, then `apply` after a reviewer approves | GCP by Workload Identity Federation (state), Vercel by OIDC (provider) |

PRs from forks get the checks but no deployment, because GitHub gives them no OIDC token.

### What the IaC holds

- **`infra/bootstrap`**, applied by hand once (it creates the trust that CI then uses):
  - GCP: the GCS bucket for Terraform state (versioned, no public access), and a Workload Identity pool that only accepts this repository's `main` branch in the `infra-plan` and `infra` environments, with direct access to the bucket (no service account, no key).
  - Vercel: two OIDC federation policies, both bound to this project and to the repository's ID: `deploy` (the `deploy` command, for the `preview` and `production` environments) and `terraform` (project settings, `main` only, `infra-plan` and `infra` environments).
  - GitHub: the environments (`production`, `infra-plan` and `infra` accept only `main`; `infra` needs a reviewer, the repo owner by default) and the Actions variables the workflows read (`VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `TF_STATE_BUCKET`, `GCP_WORKLOAD_IDENTITY_PROVIDER`, and the two policy IDs). None of them is secret.
- **`infra/vercel`**, applied by `infra.yml`: the existing Vercel project (imported), with Vercel Authentication off (the app has its own password gate, and the smoke test needs `/api/health`), the Git integration disconnected (Actions deploys instead), and the non-secret env vars `LOG_FILE` and `LOG_FORMAT`. Build settings stay in `vercel.json`.
- **Not in Terraform:** `DATABASE_URL`, `STATE_KEY` and `ACCESS_PASSWORD` stay in Vercel, set by hand (section 2), so they never reach the Terraform state or GitHub. Neon has no OIDC, so CI doesn't touch the database; `neon.ts` stays Neon's own config, applied with `neon deploy`.

### Set it up (once)

You need `gcloud`, `gh`, Terraform 1.11 or later, and owner access to the GCP project, the Vercel team and the repo.

1. **Credentials, for this one apply:**

   ```sh
   gcloud auth application-default login
   export GITHUB_TOKEN="$(gh auth token)"
   export VERCEL_API_TOKEN=<a personal token from vercel.com/account/tokens, with a 1-day expiry>
   ```

   Vercel only lets a person manage OIDC policies, so this step needs a personal token. Nothing else does, and CI never sees it.
2. **Apply the bootstrap:**

   ```sh
   cd infra/bootstrap
   cp terraform.tfvars.example terraform.tfvars   # fill in the GCP project, a bucket name, the Vercel team and project IDs
   terraform init && terraform apply
   ```

3. **Move the bootstrap's state into the bucket:** uncomment the `backend "gcs"` block in `infra/bootstrap/versions.tf`, set the bucket, run `terraform init -migrate-state`, delete the local `terraform.tfstate*`, and commit the block. Then delete the Vercel token.
4. **Hand `LOG_FILE` and `LOG_FORMAT` to Terraform:** delete those two env vars in Vercel (Settings → Environment Variables). `infra/vercel` creates them again, and would fail on duplicates otherwise.
5. **Run Actions → Infra → Run workflow** on `main`. Read the plan in the run summary: the first one imports the project, turns Vercel Authentication off, and disconnects the Git repository. Approve the `infra` environment to apply it. From then on, only GitHub Actions deploys.
6. **Commit the provider lock files:** run `terraform init -backend=false` in `infra/bootstrap` and `infra/vercel`, then `terraform providers lock -platform=linux_amd64 -platform=darwin_arm64 -platform=darwin_amd64`, and commit both `.terraform.lock.hcl` files.

### Changing it

- **Project settings:** edit `infra/vercel` in a PR (CI checks `fmt` and `validate`). After the merge, `infra.yml` plans and waits for approval.
- **Who can deploy or apply:** edit `infra/bootstrap` and apply it by hand again, with the credentials from step 1.
- **A deploy job that needs more Vercel commands** (for example `env pull`): add them to `commands` in `infra/bootstrap/vercel.tf`.
- Keep `environment:` on every job that deploys or runs Terraform: every trust matches on it.

## Troubleshooting

- **The API fails at startup with "STATE_KEY must be set":** `STATE_KEY` is missing for that environment. Preview and Production each need their own copy.
- **Everything answers 401:** the browser hasn't entered the password, or the password or `STATE_KEY` changed. Reload the page to get the password screen.
- **Connection errors under load:** check that `DATABASE_URL` is the pooled (`-pooler`) one.
- **`Not authorized.` in "Authenticate Vercel CLI" or `terraform init`:** the job's OIDC token matched no policy. Check that the job has `id-token: write` and its `environment:`, and that it runs on `main` when it deploys production or runs Terraform.
- **The smoke test gets 401 on a preview:** Vercel Authentication is still on. Run the Infra workflow (section 6, step 5).
- **A deploy fails on Python dependencies:** `backend/uv.lock` is out of date with `pyproject.toml`. Run `cd backend && uv lock` and commit it.
