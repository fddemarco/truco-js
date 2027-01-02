---
paths:
  - "backend/app/accounts/**"
  - "backend/app/routers/account.py"
  - "backend/tests/test_account_api.py"
  - "frontend/src/lib/account/**"
  - "frontend/src/lib/shop/purse.svelte.ts"
  - "frontend/src/lib/shop/prices.test.ts"
  - "frontend/android/app/src/accounts/java/app/ignitro/GoogleSignInPlugin.java"
---

# The accounts

Why they are like this: `docs/adr/2026-12-28-players-sign-in-with-google-and-the-server-keeps-their-matchsticks.md`, why everyone has one, `docs/adr/2026-12-28-everyone-signs-in-before-the-first-game.md`, and where their server is, `docs/adr/2026-12-28-the-players-server-is-the-api-alone.md`.
They are off, and [the app starts without them](../../docs/adr/2026-12-29-one-purchase-and-no-server.md): while they are, their files aren't in the players' app nor in the site (`frontend/scripts/left-out.ts`).
They are behind the `accounts` flag, and need `online` and `shop` too. Where they are on, nobody plays without signing in: `routes/+layout.svelte` shows `SignIn.svelte` instead of the page, except at a table and in `/dev`. Setting them up is in `docs/deployment.md`, section 8.

- `backend/app/accounts/ledger.py`: the balance is the sum of the movements. Never write a balance anywhere, nor change or delete a movement: what is undone is another movement.
  Every change starts with `lock`, and its route commits once.
- `backend/app/accounts/prices.json` is written by a frontend test from the shop, the achievements and the stickers. After changing what something costs or pays, `make shop-prices`.
  The server has to be released before the app that has something new: it doesn't sell what it doesn't know.
- `frontend/src/lib/shop/purse.svelte.ts` is a copy of the account where there are accounts, and the phone's own purse where there are none (the site, by default). Each is stored under its own name, and nothing goes from one to the other. Every payment goes through `buy` or `spend`, which ask the account, so they are awaited and can fail with enough matchsticks: put `AccountTrouble` under the button.
- What is given goes through `gift` or `giveGifts`, with an id that is in `prices.json`. Matchsticks added any other way are gone at the next answer of the server, `/dev`'s too.
- A 401 signs the device out, and what it had won and not told waits for the next sign-in. Any other failure leaves everything as it was: the player stays signed in and plays offline.
- The site always asks its own server, never the players' (`token.ts`). With the accounts on, the emulator's test (`frontend/scripts/app-smoke.mjs`) needs a made-up token in `localStorage.account`, and that server blocked.
- The privacy policy isn't here: it is `privacy/` and `en/privacy/` in the ignitro-web repository, and `PrivacyLink.svelte` has its address. Whatever more is kept about players has to be said there first, in both languages and with a new date.
- To try it all without Google, a test signs the tokens itself (`test_account_api.py`).
- The app's plugin is only tried on a real phone, with an app that Google knows by its signing key.
