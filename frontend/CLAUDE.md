# Frontend (SvelteKit SPA, Svelte 5, TypeScript, Tailwind v4)

Almost every module says in the comment on top what it does and why. What only one part needs is in `../.claude/rules/`, and how the UI looks and behaves in `../docs/table-design.md`.

```
src/
  app.html, app.css    the shell; Tailwind and the shared classes (.btn, .card, .input, .table-panel...)
  service-worker.ts    the offline copy (offline.md)
  routes/
    +page.svelte       the hub
    <game>/            a game's home, local, learn and rules
    truco/             truco's: learn is its own path (tutorial.md), and story/ its story mode (story.md)
    play/[id]          the table of any game, or its room
    settings/[[tab]]   the settings
    profile/           the player: username, avatar and clothes (profile.md)
    dev/               the flags and what each build has (shop.md)
  lib/
    <game>/            everything of one game
    games.ts, tables.ts, byGame.ts    how games register themselves
    table/ setup/ room/ settings/     what every game shares: the table kit, setting up a table, rooms, settings
    learn/ guide/      lessons and how to play        tutorial/       truco's lessons
    story/             truco's story mode
    components/        truco's table and shared components             stage/   3D tables
    bots/ lab/         truco's bots, the card games' lab               party/   Modo Fiesta
    hub/ look/         the hub, themes and looks      mascots/ cheers/ victory/   what comes to the table
    local/             offline games                  solo/           saving one-player games
    shop/ achievements/ flags.ts      the app for phones
    voice/ senas/      voice cantos and camera señas
    api/client.ts      the typed API client; schema.d.ts is generated
    messages/          the shared texts, es.ts (the keys) and en.ts
    rules/             truco's reglamento, page by page
    profile.svelte.ts  this device's player and settings        profile/        the player's page, and the username
packages/lab/          the bot lab for any game; imports nothing from src/
scripts/               art, music, Pyodide, the app's build
android/               Capacitor's project
static/                imported and generated files: change their source, never them
```

## Svelte and data

- Runes only (`$state`, `$derived`, `$effect`, `$props`), and event attributes (`onclick={...}`).
- SSR is off: no `+page.server.ts` and no server load functions. Pages fetch in `onMount` or `$effect`: `const { data, error } = await api.GET("/api/health")`, with `errorMessage(error)` to show it.
- API types come from `make gen-api`. Never write one by hand.
- Read the URL with `page` from `$app/state`, and navigate with `goto`.
- `/api` is proxied to `localhost:8000` (`API_PORT`) in dev.

## Texts

- Every string goes through `t("key")`, in Spanish and in English: `messages/` for the shared ones, `lib/<game>/messages.ts` for a game's own.
- Truco's rules pages (`lib/rules/es/` and `en/`) tell a player what `docs/reglamento-truco.md` says, shorter and without its numbers. Change the three together. A new page needs its entry in `SECTIONS`, with the file's `# heading` as its title.

## Layout and style

- **The page never grows past the window.** Size things from the room there is (flex, `minmax(0, 1fr)`, `clamp()` over `dvh` and `dvw`, container units), not from fixed pixels. A part that scrolls has `min-h-0` and its own `overflow-y-auto`. Only the homes scroll the whole window.
- **One layout per device.** A state switches a part with `off()` from `$lib/view` or with a class, never by adding it to the page or removing it.
- **A table's wood, felt, panels and ink are the variables of `lib/look/table.css`,** never a colour written by hand: that is how every theme reaches every game.
- What belongs with a game (its setup, its dialogs) uses `.theme-table` with `.table-panel` or `.table-glass`. Inside it, don't use indigo for teams.
- `static/avatars` and `static/cards` are cached for a year: get their paths from `$lib/avatar/avatar`, `$lib/cards` and `$lib/englishCards`, which add the art's hash.
- `Tooltip` shows a plain `title`.
- When a change breaks a rule of the design guide on purpose, change the guide and log the decision in `../docs/ui-decisions/`.

## Tests and logs

- A test that renders nothing and reads no storage starts with `// @vitest-environment node`: a browser costs it half a second.
- An animation is waited for on fake timers, never on the real clock.
- Test behaviour (logic, rendering, error states). Don't write tests that only check that a file, an asset or a translation exists.
- `log.info("area.what", { ...flat fields })` from `$lib/log`, never sentences. From info up they reach the backend's log. `localStorage["log:level"] = "debug"` shows more.

## Commands

- `pnpm test`, `pnpm lint` (svelte-check and prettier), `pnpm build`.
- `pnpm vosk-model`: the speech model of the voice cantos, once.
- `pnpm dev:app`: the Android app's build, in the browser (`docs/android.md`).
- Art, music and the bot labs are in `art.md`, `music.md`, `bots.md` and `card-game-bots.md`.
