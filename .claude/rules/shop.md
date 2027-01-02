---
paths:
  - "frontend/src/lib/shop/**"
  - "frontend/src/lib/flags.ts"
  - "frontend/src/lib/publish*"
  - "frontend/src/lib/times.svelte.ts"
  - "frontend/src/lib/*/times.ts"
  - "frontend/src/routes/dev/**"
  - "frontend/android/**"
  - "frontend/scripts/build-app.mjs"
---

# The app for phones, its flags and its shop

How to build, try and publish it is in `docs/android.md`.
Why it is like this is in the four ADRs of 2026-12-24 and the two of `/dev` publishing (`grep -l "shop\|flags" docs/adr/*`).

- `lib/flags.ts`: what each flag is, and why the app can't have it, if it can't (`notInApp`).
  `lib/published.json`: whether the site's visitors and the app's players have it, and the app's games.
  A developer build (the site, `pnpm dev`) changes them at `/dev` as a draft in that browser (`lib/published.ts`), and gives the file to paste on GitHub as a pull request (`lib/publish.ts`); the user build can't.
  A new flag needs its line in both files. The tests take the switches of `lib/published.fixture.ts`, so a new flag goes there too; what they check of the real file is that it is possible, on the pull request that publishes.
  Ask for a flag (`flags.shop`), not for `IN_APP`, which is only for what being inside a native app changes (the back button, the music in the background, Google Play).
- Deprecated, a feature or a game is off for everyone, on the site too, and what is left is to delete its code, its flag and its line in `published.json`.
- `<game>/times.ts`: how long each event is shown. `published.json` keeps only the times that were changed, for the site and the app alike.
  `timesOf` reads them as each beat is made. `/dev`'s "Try" puts a panel at the table (`components/TimesPanel.svelte`) that changes them while playing, and shows an event again (`TableSession.replay`).
  Some games' server waits about these times before it deals (`SHOW_MS` in their `session.py`), and doesn't know of the changed ones: after a big change, change it there too.
- `shop/items/*.ts`: what is sold, a file per thing; nothing lists them.
  An `id` or a `product` never changes and is never used again: they are in players' purses.
  A price of 0 is what everyone has, and each place (`placeOf`) with something to buy needs exactly one, to go back to. The pet by day (`pet:day`) has none: Nocturna covers it.
  A pet lives at home `by` day or by night, and the player has one of each on.
  Each pet's coats are a shelf of their own (`SHELVES`), and only whoever has the pet has or can buy them.
- `shop/ShopTile.svelte`: the tile of anything the player chooses to wear, here or on another page. A tap puts on what they have, and only its border and its tick say so (`docs/ui-decisions/2026-12-28-a-tap-puts-it-on.md`). Don't write another tile, nor words such as "In use".
- `shop/purse.svelte.ts`: the matchsticks, what was bought and what is in use. `usedBack`, `usedPet` and `usedCoat` say what to draw, and are null with the shop's flag off; `usedPet` takes whether it is night. `visitorAt` says who comes to a table: by day Popcorn only if the player has him, where there is a shop.
  A payment is awaited: with an account the server is asked first (`accounts.md`).
  `gift` and `giveGifts` give what is given only once ever, by its id: the stickers' (`stickers.md`), each achievement's level.
  It is stored under a seal (`shop/seal.ts`), so an edit by hand starts it again. In a test or a script, write it with `sealed()`. The seal's key never changes, and nothing sold for money can rest on it (`docs/adr/2026-12-28-the-purse-is-sealed-until-a-server-keeps-it.md`).
- Finishing or winning a game pays nothing. Truco's achievements do, each level once, when the player collects it (`achievements.md`).
- `shop/share.ts`: sharing the game, the other way to earn them (`docs/adr/2026-12-27-sharing-pays-not-installing.md`): what each time pays (`FIRST`, `WEEKLY`) and the link. It is behind the `sharing` flag, and shown by `ShareGame.svelte`.
- `shop/products.ts`: what Google Play sells. Ignitro full is the only one: `hasFull` says who has it, which ends the story's waits. It brings everything that has a price in matchsticks, a new item too (`brings` in `items.ts`), and the things with `product: FULL` and `price: null`, which matchsticks don't buy (`docs/adr/2026-12-29-the-purchase-brings-the-whole-shop.md`). Adding to it is fine, taking out isn't: people paid for it.
- `scripts/left-out.ts`: while a feature is off for the app, the user build has stand-ins (`lib/off/`) in place of its files, and `android/app/build.gradle` does the same with Google's sign-in. A new export of a file that is swapped needs one in its stand-in.
- `shop/FullOffer.svelte`: the window that offers Ignitro full as the app opens. `shop/offer.ts` says when (the third day of playing, then once a week), and `/dev` and the hub's icon (`FullIcon.svelte`) open it at any time. So does a tap on a price there are too few matchsticks for (`shop/short.ts`, which every button with a price asks). Don't offer it anywhere else but in the shop (`docs/ui-decisions/2026-12-30-the-full-game-is-offered-as-the-app-opens.md`, `docs/ui-decisions/2027-01-02-too-few-matchsticks-open-the-full-games-offer.md`).
- `shop/till.svelte.ts`: buying with money, through a `Cashier`: `google.ts` in the user build of the app, `pretend.ts` everywhere else.
  A question that fails never takes anything from the player.
- A card back is an SVG drawn by `scripts/shop-backs.mjs` (`pnpm gen-cards` writes them), 400 × 600 with the deck's margin, and a new one is the same both ways up.
  Every deck costs 200, but the two of Ignitro full. Only the player who uses it sees it: the others see their own (`docs/ui-decisions/2026-12-28-card-backs-are-pictures-with-a-theme.md`).
- A coat is a set of colours and a hat (`lib/mascots/coats.ts`), over the pet's own drawing.
- A new pet: its file in `lib/mascots/pets/` (`mascots.md`) and its item here, at 1000 matchsticks.
  `by` is the time of day that is its own. A pet is an animal, with at most a funny hat, and nothing that a player reads says which character inspired it (`docs/ui-decisions/2026-12-28-pets-are-animals.md`).
- The avatars' skins are not in `items/`: they are made from `lib/avatar/skins.ts`, which has their names and price, and are sold in the profile, on no shelf (`profile.md`).
  The one in use is `profile.character`, never a place of `purse.using`.
- `android/`: Capacitor's project, with a plugin of ours for Google Play Games (`achievements.md`). `res/mipmap-*` are drawn by `pnpm gen-cards`. Never put a signing key in the repository.
