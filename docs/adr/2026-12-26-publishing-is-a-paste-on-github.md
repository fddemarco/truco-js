# Publishing is a paste on GitHub

- **Status:** Accepted
- **Date:** 2026-12-26

## Context

**Publicar** opened the pull request itself, as the person signed in with a GitHub App ([the record](2026-12-26-dev-publishes-with-a-pull-request.md)).
For that the site needed the app, a secret in Vercel, two routes in the API, and a token that can write to the repository in the browser for a while.
Publishing is done now and then, by the few who can write to the repository.

## Decision

- `/dev` makes the new `published.json`, and the person pastes it in GitHub's own editor, which commits it to a new branch and opens the pull request.
- The draft goes over what `main` has at that moment, read from GitHub without signing in, so a paste doesn't undo what was published since the last release. If it can't be read, there is nothing to copy.
- The GitHub App, its two routes and its two variables are gone.

The rest of the earlier record stands: what is published is a file, changed by a pull request, and it takes effect with a release.

## Options considered

- **The GitHub App:** one click less each time, for a secret to look after and a token that a malicious script in the page could take.
- **GitHub's device flow:** no secret, but still a token, a code to type in, and it is easier to use for phishing.
- **A link to a pull request already filled in:** the change has to be on a branch before, and only someone signed in can put it there.

## Consequences

- The site holds nothing that can write to the repository. Who may publish is GitHub's to say, by the person's own login.
- Publishing takes a paste and a few clicks, and the person chooses the branch: `main` should only take pull requests (`docs/deployment.md`, section 3).
- Reading `main` without signing in works because the repository is public. If it becomes private, `/dev` needs another way.
