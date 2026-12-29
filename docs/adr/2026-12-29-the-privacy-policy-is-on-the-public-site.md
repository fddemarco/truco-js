# The privacy policy is on the public site

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

Google Play and Google's sign-in ask for the policy at a public address, and the app has to link to it.
It was a page of the API, `/api/privacy`, for [the players' server](2026-12-28-the-players-server-is-the-api-alone.md), which isn't set up yet.
Now Ignitro has a public site, [ignitro-web](https://github.com/fddemarco/ignitro-web), and the policy is there too.

## Decision

- **The only policy is the site's:** https://fddemarco.github.io/ignitro-web/privacidad/ in Spanish and https://fddemarco.github.io/ignitro-web/en/privacy/ in English. The app links to the one in its language.
- **The API has none:** `/api/privacy`, its page and `CONTACT_EMAIL` are gone.
- **The page to delete an account stays in the API,** `/api/account/deletion`: it needs Google's sign-in.

## Options considered

- **Both.** Two texts that have to say the same, and sooner or later don't.
- **`/api/privacy` sends to the site.** Nothing published ever had that address, so nobody needs it.

## Consequences

- The address can go in Google's forms before there is a server.
- A change to what is kept about players needs a pull request in each repository. A test (`test_account_api.py`) fails when an account has a new column, and says so.
- If the site moves, `PrivacyLink.svelte` and Google's forms have to be changed, and the apps already installed keep the old address: it has to go on working.
