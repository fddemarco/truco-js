# Production takes only released commits

- **Status:** Accepted. Which checks it asks for is superseded by [CI runs the tests a change affects](2026-12-28-ci-runs-the-tests-a-change-affects.md): only `Release tag`, which now includes the whole suite
- **Date:** 2026-12-23

## Context

A push to the branch `production` goes live ([Only version tags deploy](2026-12-23-deploy-on-version-tags.md)). Anyone who can write to the repository could push there by hand, tools working for them included, and skip the tag and the checks.

The release workflow pushes with its own token. The usual rule, "restrict updates" with an exception for whoever may push, doesn't fit: GitHub doesn't offer that token as an exception.

## Decision

- `production` has a ruleset with no exceptions, not even for the admin. It accepts a commit only if three checks passed on it: `Release tag`, and the backend and frontend checks of `ci.yml`.
- `Release tag` is a job of `release.yml`, so it exists only on commits that got a version tag, and passes only if they are on `main`.

## Options considered

- **Restrict updates, with a deploy key as the exception:** only the key's holder could push. But the key is a permanent secret that can write to the whole repository, `main` included.
- **Restrict updates, with a GitHub App of our own:** the same with short-lived tokens, but an app to create and look after, and its private key to store.
- **Require a pull request into `production`:** the workflow couldn't push, and a release would be a pull request instead of a tag.

## Consequences

- A release needs green checks: a tag pushed before they finish fails, and its job is run again.
- A push by hand still works for a commit that was already released, which changes nothing that a release wouldn't.
- It stops mistakes, not an attacker with write access, who could add a workflow with a job of the same name.
- The ruleset lives in GitHub's settings and finds the checks by name: renaming one of those jobs blocks releases until the ruleset is changed.
