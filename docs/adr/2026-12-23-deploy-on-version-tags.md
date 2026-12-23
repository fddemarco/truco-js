# Only version tags deploy

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

Vercel's GitHub integration deployed every push: a preview for each branch and production for each merge to `main`. 53 pull requests were merged in the last two days, so:

- Production changed many times a day. Each change makes every player's browser download the new version for offline play (16 MB, see [A new version installs quietly](2026-12-23-a-new-version-installs-quietly.md)).
- The Hobby plan allows 100 deployments a day and builds one at a time. Every push to every branch counted.

Vercel's integration reacts to branches, not to tags.

## Decision

- Production changes only when a version tag (`v*`) is pushed on a commit of `main`.
- The tag runs `.github/workflows/release.yml`, which moves the branch `production` forward to that commit. It refuses a commit that isn't on `main`, and never forces the branch back.
- `production` is Vercel's production branch, and the only one it deploys (`git.deploymentEnabled` in `vercel.json`). Vercel still clones and builds the code, and runs the migrations, as before.
- Pull requests and merges to `main` deploy nothing.

## Options considered

- **The Vercel CLI in the workflow** (what [Vercel's guide](https://vercel.com/kb/guide/can-you-deploy-based-on-tags-releases-on-vercel) does): needs a Vercel token with access to production as a secret of a public repository. The CLI also uploads the files, and Hobby [limits that to 100 MB](https://vercel.com/docs/limits#static-file-uploads): the source is 86 MB already, and each game's music adds about 3 MB. Building in GitHub Actions instead would also bring the database's URL there, for the migrations.
- **Vercel's API or a deploy hook from the workflow:** no upload, but also a secret. Vercel doesn't document whether they work while automatic deploys are off, and [one project](https://github.com/VNCHub/nossa-conta/pull/19) found that its hook stopped.
- **Stop the previews only:** one setting, but every merge would still reach the players.
- **Keep the previews and release on tags:** previews share production's database and never migrate, so they were of little use for testing, and every push would still build one.

## Consequences

- Players download a new version once per release, not once per merge.
- What is on `main` isn't live until someone tags it, a hotfix included.
- A pull request has no preview link. Try it locally (`make dev`), or make a preview by hand with `vercel deploy`.
- A release takes several migrations at once, so dropping a column has to wait for a later release than the one that stops using it.
- The production branch is set in Vercel's dashboard, not in the repository. If it is changed back to `main`, releases become previews.
- GitHub can refuse a workflow's token that moves a branch over changes to `.github/workflows/`. If that happens, the release fails with nothing changed, and the branch is moved by hand (`docs/deployment.md`, Troubleshooting).
