# The app for phones is the web app inside Capacitor, with its files and its engine

- **Status:** Accepted
- **Date:** 2026-12-24

## Context

The first app is for Android, and iPhones and Steam come later.
Games where everyone is on one device already run without a server: the engine is Python in the browser (Pyodide).
Selling digital goods on Android needs Google Play's own payments.

## Decision

`frontend/android/` is a Capacitor 8 project that carries the built web app (`build-app/`) and opens it in the phone's WebView.
Nothing is downloaded: the engine, the art and the music are in the app, and there is no server to fall back to.
Purchases go through `@capgo/native-purchases` (Google Play Billing).
GitHub Actions builds it (`android.yml`), and tries it in an emulator; the signed bundle is made by hand (`android-release.yml`).

The app's id is `app.ignitro`. Google Play never lets it change once a version is uploaded.

## Options considered

- **A Trusted Web Activity** (the website in a full-screen Chrome). Much smaller, but it is the website: it needs the first visit online, costs hosting for each player, and has the website's features.
- **React Native, Flutter or native code.** The tables, the art and the engine would be written again.
- **Tauri.** It also builds for Steam's computers, but its phone side is younger and has no maintained payments plugin. Steam can still use it or Electron over the same `build-app/`.
- **Capacitor 9.** Its tools need Node 24, and the project uses Node 22.

## Consequences

- iPhones need a second Capacitor platform over the same files, and the same payments plugin covers them.
- The app is heavy for a card game (about 60 MB before compression), mostly the engine and the music.
- It needs a WebView of version 111 or newer (Tailwind 4). An older one gets a page that asks to update it.
- `frontend/android/` is in git and changed by hand; what `pnpm app:sync` copies into it isn't.
- The app logs to nowhere: a bug report is the file the table's menu makes.
