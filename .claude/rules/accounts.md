---
paths:
  - "backend/app/accounts/**"
  - "backend/app/routers/account.py"
  - "backend/tests/test_account_api.py"
  - "frontend/src/lib/account/**"
  - "frontend/src/lib/shop/purse.svelte.ts"
  - "frontend/src/lib/shop/prices.test.ts"
  - "frontend/android/app/src/main/java/app/ignitro/GoogleSignInPlugin.java"
---

# The accounts

Why they are like this: `docs/adr/2026-12-28-players-sign-in-with-google-and-the-server-keeps-their-fosforos.md`, and where their server is, `docs/adr/2026-12-28-the-players-server-is-the-api-alone.md`.
They are behind the `accounts` flag, and need `shop` too. Setting them up is in `docs/deployment.md`, section 8.

- `backend/app/accounts/ledger.py`: the balance is the sum of the movements. Never write a balance anywhere, nor change or delete a movement: what is undone is another movement.
  Every change starts with `lock`, and its route commits once.
- `backend/app/accounts/prices.json` is written by a frontend test from the shop, the achievements and the stickers. After changing what something costs or pays, `make shop-prices`.
  The server has to be released before the app that has something new: it doesn't sell what it doesn't know.
- `frontend/src/lib/shop/purse.svelte.ts` shows either the phone's own purse or the account's copy, each stored under its own name. Every payment goes through `buy` or `spend`, which ask the account when there is one, so they are awaited and can fail with enough fósforos: put `AccountTrouble` under the button.
- What is given goes through `gift` or `giveGifts`, with an id that is in `prices.json`. Fósforos added any other way are gone at the next answer of the server, `/dev`'s too.
- A 401 signs the device out. Any other failure leaves everything as it was.
- To try it all without Google, a test signs the tokens itself (`test_account_api.py`).
- The app's plugin is only tried on a real phone, with an app that Google knows by its signing key.
