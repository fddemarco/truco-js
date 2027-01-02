# The Android app

The app is the website's code, built for a phone (`docs/adr/2026-12-24-phones-get-the-web-app-inside-capacitor.md`). It plays truco without a connection and has the shop. What it has and what it doesn't is in the flags (`docs/adr/2026-12-24-one-code-base-two-builds.md`).

## Choose what it has

The website is the developer build. Open `/dev`:

1. **See this browser as: The app** shows what the app's players will see, shop included, with purchases that charge nobody.
2. Switch features on and off, for the site and for the app, and choose each game: not there, coming soon, or playable. What the app can't have yet says why. **Deprecated** turns something off for everyone, until its code is deleted. Only this browser sees the changes.
3. Set how long each event of a game is shown, under **Times on screen**. **Try it** opens the game with a panel at the table: a change is seen from the next event on, and **Ver** shows the last one of that kind again. The times are the same for the site and the app.
4. **Publish** gives you the new `published.json`: copy it, open it on GitHub from there, paste it over all of the file, and commit it to a new branch with a pull request. Its checks run on that combination, and to have its APK, run the **Android release** workflow on that branch.
5. Merge it and release a version (`docs/deployment.md`, section 6): the site has it. For the app's players, make the Android release after that.

**Medir la cámara**, under the voice and camera's flag, tests how many signals the camera reads right ([experiments.md](experiments.md)).

**Look and listen**, in `/dev`, opens a popup with the app's animations (the MVP's scenes and the words over the table), pictures and sounds, to see and hear them without playing. Tick there the voices that each avatar can say as the MVP: it is a change like the others, published in the same way.

The first button in `/dev` adds 9999 matchsticks, as many times as it is pressed, even with the shop off. Under **Shop** it also empties the purse, and says how the next pretend purchase goes (bought, pending, cancelled or failed).

## Install it on a phone

The **Android release** workflow (**Actions → Android release → Run workflow**, with a branch in **Use workflow from**) deals a truco in an emulator and leaves two files to download:

- `ignitro-user`: what players will have.
- `ignitro-developer`: everything, with `/dev` in the home's footer. It installs beside the other one.

Unzip it, open the `.apk` on the phone and allow the installation. They are signed with a debug key, so they can't be uploaded to Google Play, and Google Play's purchases don't work in them.

## Build it here

It needs Android Studio (or the Android SDK 36 and Java 21), and ffmpeg.

```bash
cd frontend
pnpm build:app              # or: pnpm build:app --developer
pnpm app:sync
cd android && ./gradlew assembleDebug
```

`pnpm dev:app` opens the user build in the browser, without Android. `bash scripts/app-smoke.sh <apk> <folder>` tries an APK on the phone or emulator that `adb` sees.

### How much it weighs

`pnpm build:app` ends with what a phone downloads, part by part, and fails above the limit in `scripts/build-app.mjs`.
Everything is made smaller there, and only there ([how, and what is left to do](adr/2027-01-01-the-app-is-packed-smaller-than-the-site.md)): how much is at the top of `scripts/shrink-app.mjs`.

## Publish it

Done once, by the owner of the account:

1. **Play Console account** (US$25, once), with the identity check, and a payments profile to be paid. A personal account made after November 2023 has to run a closed test with at least 12 people for 14 days in a row before it can publish to everyone.
2. **Create the app** with the package `app.ignitro`. It can't be changed after the first upload.
3. **The upload key.** Make it, and keep the file and its password somewhere safe outside the repository:

   ```bash
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   base64 -w0 upload.jks
   ```

   In GitHub, Settings > Secrets and variables > Actions: `ANDROID_KEYSTORE_BASE64` (what the second command printed), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`upload`) and `ANDROID_KEY_PASSWORD`.

4. **The products.** Monetize > Products > One-time products: one for each `product` in `frontend/src/lib/shop/items/`, with the same id, active. Today there is one, `ignitro_full`: name it "Ignitro full", at about US$4.99 ([what it brings](adr/2026-12-29-the-purchase-brings-the-whole-shop.md)). Until it is active the shop shows it with no price, and it can't be bought. `pet_carpincho` was one before the app was published: don't use that id again. The price that players see is the one set there.
5. **License testers.** Settings > License testing: the accounts listed there buy without being charged, in a version installed from Google Play's internal test.
6. The store's page: its images (`make marketing`, then `data/marketing/google-play/`), privacy policy (`https://fddemarco.github.io/ignitro-web/privacidad/`), content rating, audience (13-15, 16-17 and 18 and over: [why](adr/2026-12-28-the-app-is-for-13-and-older.md)) and data safety. The app sends us nothing. Google handles the purchases, and the achievements of whoever signs in to Google Play Games.

### The accounts, if they are turned on one day

The app starts without them ([why](adr/2026-12-29-one-purchase-and-no-server.md)), and their code isn't in it: turning them on in `published.json` puts it back. They need the players' server and Google's ids first: `docs/deployment.md`, section 8. Data safety then has to say that the app sends us a user id (Google's) and what the player has and does with their matchsticks, encrypted on the way, and that it can be deleted in the app and at the server's `/api/account/deletion`. What else Google Play asks for because of them:

- **A way in for its reviewers** ([its rules](https://support.google.com/googleplay/android-developer/answer/15748846)). Make a Google account only for them, without two-step verification, and give its address, its password and how to sign in, in English, in Play Console's app access. It has to work at any time and from any country: without it the app can be rejected. The automatic tests before a release sign in to Google by themselves.
- **Deleting the account, in the app and on the web** ([its rules](https://support.google.com/googleplay/android-developer/answer/13327111)). Both are built.
- **A privacy policy, linked in Play Console and inside the app** ([its rules](https://support.google.com/googleplay/android-developer/answer/10144311)), at a public address that isn't a PDF. It is a page of the public site, `https://fddemarco.github.io/ignitro-web/privacidad/`, in the [ignitro-web](https://github.com/fddemarco/ignitro-web) repository ([why](adr/2026-12-29-the-privacy-policy-is-on-the-public-site.md)), and the app links to it in Settings, and where it asks to sign in. This one is needed without accounts too, and today it says that nothing is kept. Whatever more is kept about players has to be said there, in both languages and with a new date.

When they are turned on, everyone starts again with 200 matchsticks, so first decide what happens to those that players have by then, and the achievements that a phone had wait on their page to be collected.

Signing in works only in an app that Google knows by its signing key: the version from Google Play's internal test, not the APKs of the Android release workflow.

### The achievements in Google Play Games

The app counts them by itself; this makes them show in the player's Google Play profile too. Until it is done, the app doesn't mention Google Play. Once only:

1. **Turn it on.** Play Console > Grow users > Play Games Services > Setup and management > Configuration: create the game's project, with Spanish as its language, and add English (United States) as a translation. Add an Android credential for `app.ignitro` with the SHA-1 of the **app signing key** (Test and release > Setup > App signing), not the upload key's: with the wrong one nobody can sign in.
2. **Make the file.** `cd frontend && pnpm play-achievements zip` writes `play-achievements.zip`: the 106 levels in Spanish and English, with their points and medals. It has only the games that are in the app: when another one is released, import its rows.
3. **Import it.** In Achievements, on the same menu: Import achievements, upload the file and save as draft. Check a few before going on: once published, an achievement can't be deleted.
4. **Bring the ids back.** In Achievements, Get resources shows an XML: save it as a file and run `pnpm play-achievements ids <file.xml>`. It writes `src/lib/achievements/play.json`, which goes in a pull request (the ids aren't secret). If it names some it couldn't find, add them there by hand.
5. **Try it.** Add yourself under Testers, on the same menu; until the game is published there, only testers can sign in. Turn on **Achievements, in the games that have them** for the app in `/dev`, publish it, and install the version from Google Play's internal test: it doesn't work in the APKs of the Android release workflow, which have another key.
6. **Publish** the Play Games Services project (Publishing, on the same menu) with the app's release.

For a new achievement or a new level, add only that one in Play Console by hand, or import a file with just its rows, and bring the ids back again.

The shop's button to share the game (**Matchsticks for sharing the game, in the shop** in `/dev`) sends the app's page in Google Play, which doesn't exist until the first version is published to everyone: turn it on with that release. Play Console shows the visits it brings under the source `app`.

For each version: release the site first, then run the **Android release** workflow on its tag: in **Use workflow from**, pick it under Tags. The version is the tag's: `v1.4.2` is 1.4.2 for players and 10402 for Google Play, which takes each number once, so another bundle needs another tag. It makes the bundle only if a truco can be dealt in the emulator. Then download the `.aab` and upload it in Play Console, first to the internal test. The workflow publishes nothing by itself.

## The stickers

The app has two packs of stickers, free for everyone, at `/stickers`, behind the `stickers` flag: the avatars making signals, and Ignitro's words, which move.
The first pack a player adds gives them 500 matchsticks (`GIFT` in `lib/stickers/album.svelte.ts`), once ever.
Why they are like this: `docs/adr/2026-12-27-stickers-are-files-of-the-app.md`.

- **WhatsApp** takes them from the app, so they work as soon as it is installed. They are tried on a real phone with WhatsApp: the emulator has none.
  In Google Play's listing, put the word `WAStickerApps` in the description, which is how WhatsApp's "get more stickers" finds the app. Don't put "WhatsApp" in the app's name.
- **Telegram** has them as two public packs, uploaded once, and again when they change. Until then the app shows no button for it.
  1. In Telegram, ask `@BotFather` for `/newbot` and copy its token. The bot's name stays in the packs' links for good.
  2. Send your new bot any message: the packs will belong to your account.
  3. `TELEGRAM_BOT_TOKEN=... uv run tools/stickers/telegram.py`. The token is a password: never commit it.
  4. It writes the packs' names in `frontend/src/lib/stickers/telegram.json`, which goes in a pull request.
- **To change them:** `frontend/scripts/stickers.mjs`, then `pnpm gen-stickers`. WhatsApp updates a player's pack by itself after the app is updated.

## Give the app something new

- **A feature or a game:** publish it from `/dev`.
- **A new feature:** its flag in `frontend/src/lib/flags.ts`, and its values in `published.json`.
- **Another sticker:** `frontend/scripts/stickers.mjs` (`.claude/rules/stickers.md`).
- **Something for the shop:** a file in `frontend/src/lib/shop/items/` (`.claude/rules/shop.md`), and its product in Play Console if it is sold for money.
