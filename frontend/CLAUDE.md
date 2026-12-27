# Frontend (SvelteKit SPA + Svelte 5 + TypeScript + Tailwind v4)

```
src/
  app.html, app.css      shell + Tailwind import + shared classes (.btn, .card, .input, .table)
  routes/
    +layout.ts           ssr = false (SPA mode; adapter-static with index.html fallback)
    +layout.svelte       shell: one window-high grid (`h-dvh`): a bar with home / rules / settings, then `main`, the only thing that scrolls (the body never does; it scrolls back to the top on navigation). The bar is switched off on the homes, whose content scrolls the whole window, and at the table, where it keeps its room and whose own menu has settings and leaving; welcome dialog until the profile has a name; logging setup
    +page.svelte         the games hub: GamesHub (a matchbox per game from `lib/games.ts`, grouped by kind, truco the first of the card games; games still being built show shut, as coming soon; HomeCorner and settings)
    truco/+page.svelte   truco's home, on the hub's table: HomeMenu (its matchbook, PlayButtons drawn as signs (lib/hub/PlaySign), every game's two ways to play: Crear sala (makes a room and goes to it) and Partida local, then two cards for learn and reglamento, and settings; every other look shows GameHome instead). HomeHeader is the header it shares with the hub: ScreenButton and HomeCorner, held in place while the table scrolls. Truco's pages live under /truco: truco/local, truco/learn, truco/rules (below, by their folder name)
    settings/[[tab]]     the settings: SettingsMenu (lib/settings) filling the window under the bar, its tab in the address; the old pages' and `?tab=` links open the tab that has theirs now, and back goes to the page the player came from
    play/+page.ts, learn/[...path], rules/[...path]   old links from before the hub: redirect to the same page under /truco (`lib/legacy.ts`); the table stays at play/[id] for every game
    rules/               (under truco/) how to play (HowToPlay: controls, examples, señas), then the reglamento index; sidebar layout and [slug] pages. Every other game's `<game>/rules` is lib/guide's RulesPage
    story/               (under truco/) the story mode: StoryStart (Novato or Novata), and [tier]: the map with a league beside it (`.claude/rules/story.md`)
    learn/               (under truco/) the learning path (levels in four tiers, basic, intermediate, advanced and champion, each a card on the felt; the next unfinished one on top with its button, none locked) learn/[level]: Lesson plays it, and learn/machete: the Cheatsheet, and learn/asistido: assisted mode (pick the rival, one of the champion's levels, then a strict pica-pica game where ChampionHint pops up on each of your turns with the card or canto the champion would play, "Hacerlo" plays it; the game is marked `assisted: "coach"` in its stored game)
    local/               (<game>/local) Partida local: one screen, ready to start (lib/setup/LocalSetup with the game's SetupGame); <game>/play redirects there
    play/[id]            the table of any game: one spectator look at the game says which, then RoomPage (lib/room, a game still being set up; the page switches when its host starts and when its people go back to it), TrucoPage (lib/components) or EscobaPage (lib/escoba) takes over. Truco's is a TrucoSession inside TableShell (lib/table: lobby while seats are open, the host's "free seat" for players away, seat switcher, hot-seat curtain) with truco's GameTable, assisted mode and the shuffle sound while the table waits to deal
  lib/                   the folders not listed here have their own file in ../.claude/rules/ (all of them, and which files each is about: `ls ../.claude/rules`):
                         every game's lib/<game>/ (by its id), and bots/, lab/, components/, table/, setup/, room/, tutorial/, learn/, guide/, party/, stage/, hub/, look/, voice/, senas/, local/
    app.ts               APP_NAME (Ignitro, what players see as the app's name) and APP_LOGO; truco is only the game's name, and the old identifiers that keep it (ADR 0021)
    games.ts             the hub's catalogue (GAMES: each lib/<id>/entry.ts: id, name, group, order, hint, `soon` while being built, players, the cards on its tile, its arcade paint; GROUPS)
    byGame.ts            a game registers itself: how what every game has (`import.meta.glob("./*/entry.ts")`) is read by id (docs/adding-a-game.md)
    tables.ts            TABLES: the table of each game at /play/<id>, its lib/<id>/table.ts
    flags.ts             (with published.json) what each build has (developer: the site, with /dev; user: the app in Google Play): `.claude/rules/shop.md`
    shop/                the app's shop: things, purse, what a game pays, Google Play: `.claude/rules/shop.md`
    achievements/        what a finished game adds to the player's achievements, their page and medals, Google Play Games: `.claude/rules/achievements.md`
    native.ts            what the app for phones does that a page doesn't (Android's back button)
    legacy.ts            movedPath: where an old link (/play, /learn, /rules, /truco/play) lives now
    api/client.ts        typed openapi-fetch client `api` + type aliases
    api/schema.d.ts      GENERATED by `make gen-api`, not in git; do not edit
    cards.ts             card/suit asset paths + Spanish card names
    cardPreload.ts       preloadDeck("spanish" | "english"): a table fetches its whole deck when it opens and holds it, so a rival's card never flies blank; every card game's page calls it
    game.ts              table helpers: action labels, prompt, 3-3 seating (across, seatsAcross, tableColumns: one against one sits face to face in the middle column), envido said aloud (envidoSaid: in the order said, replayed like the engine; bestSaid), seña keys, fanLayout, tally (fósforos), team names
    solo/                one-player games (ADR 0013): save.ts (soloSave: a game's state, records and options in localStorage `solo:<game>[:<name>]`, saved after every move, read back through the game's own `parse`, which returns null for anything it can't take)
    cheers/              the words that burst over the table after a great play: each game scores its moves in its own cheers.ts (`.claude/rules/cheers.md`)
    story/               truco's story mode: the leagues, their rivals and what is kept: `.claude/rules/story.md`
    victory/             the MVP's scene at the end of a game, one per avatar; each game says who it is in its own mvp.ts (`.claude/rules/victory.md`)
    settings/            the settings menu, one for the page and every table: `.claude/rules/settings.md`
    mascots/             Nocturna (the black cat, by night) and Pochoclo (the white dog, by day), beside every game's table on a computer and on the hub by night: see `.claude/rules/mascots.md`
    gameSession.svelte.ts  TrucoSession (extends the kit's TableSession): truco's act/sena, its beats from the steps (replay from `base`, at the profile's timing), señas live while beats play (`display`), the sweep on a deal, sounds, and the host's client-side bots (chained bots move without waiting for the refresh)
    scoring.ts           new-game scoring: target, canto chains within one family (nextCantos), defaults (no quiero = the chain minus its last canto, querido), parse/set/remove (a chain once), scoringSetup (null = reglamento)
    controls.ts          how the table is played, one rule on every device: cards and cantos act at once (a click, a tap or their key; no hold to confirm); a card can also be dragged onto the felt (droppedOnFelt); keptSlots (each card keeps its key, card1..card3, for the whole mano); a seña starts once held SENA_PRESS_MS (0.2 s, also the camera's hold) and lasts until let go (`SenaPress`; on a phone a tap makes one of SENA_TAP_MS); a bot's waits until the viewer looks at it (senas/waiting.ts); panelSlots (ActionPanel's fixed slots: the envido row, fold / call / raise, replies (Reclamar, Objetar), extras (truco levels past the next one too, to skip the chain in interactive mode, 12.3), other numbers), MOBILE_QUERY (a phone gets the vertical touch table), swipeDirection + inSwipeZone (sideways swipes turn to another player)
    keys.ts              key bindings: commands (cards, cantos, table, señas), KEY_GROUPS + commandLabel, preset "qwerty" (by frequency and ergonomics: left hand on the keys, right on the mouse), custom over it (never two commands on a key), actionForKey, senaForCode, key labels
    animation.ts         move beats from the server's steps (each move with the table right after it: never rebuild state on the client), per-beat timing (bots think, 1-2 s a move; a deal sweeps the last mano's cards back first), the player's Timing (three independent sliders, Ajustes > Velocidad, in named sections: `animations`, a speed multiplier on every beat but a canto's and on GameTable's animations through `--pace`, default 2× = the old Rápida; `cantoMs`, how long a SAID move stays up (its bubble through `--say`), default 0.55 s; `senaMs`, the least time a seña seen stays up, default 0.1 s, see senas/timing.ts SenaDisplay; TIMING_RANGES, timingLabel; speedOf: the nearest server SPEEDS normal/fast/instant for a new game's wait between manos); truco's Beat extends the kit's (lib/table/beats.ts)
    profile.svelte.ts    this device's player: name, character, music/sfx volume, mute, key layout + custom keys, key hints (`keyHints`: the keys on the table's cards and cantos and the SenaBar itself, toggled by Tab), timing (`timing`: animations, cantoMs, senaMs; `speedOf(profile.timing)` is sent as a new game's `speed`: the server's wait between manos), new-game scoring, voice/camera opt-ins (voice, camera, cameraWhen, cameraGestures for HARD_SENAS; all off by default), whispers (the champion's asides in strict pica-pica; off by default), wholeTeam (playing for the partners too in truco's Partida local; off by default), cardScale (the played cards' size, 0.5 to 1 in 0.05 steps, 1 by default) (localStorage); `bindings()`
    playedCards.ts       the played cards' size on the felt (playedCardSize: most of what fits in the felt (`fill`) up to a cap per device, the rest split into equal margins around the stacks, times the profile's cardScale; stacks too big to fit one above the other move apart sideways (far left, near right) and the mazo takes the corner they leave free in the dealer's column; on a phone the mazo sits beside the dealer's face instead); spreadNudge (a stack spread out to be read stays on the felt); CARD_SIZES presets, parseCardScale, cardSizeOf
    audio.svelte.ts      music + sound effects on <audio> (static/audio/), volumes from the profile, sfxFor(beat kind), each page's playlist (playlistFor; the layout switches them) or the one the player chose for the whole app, and what the playlist tab's buttons do (`.claude/rules/music.md`)
    songs.ts             every song (each lib/<game>/music.ts, the menus') by style of music, the playlists that makes, which one each game plays, and which songs are on (`isOn`, from the profile)
    markers.ts           30 markers (badges worn over a bot's picture to tell bots apart: keys and colours in markers.json, the server's `Marker`; art generated by `pnpm gen-cards` into static/ui/markers/); MarkerPicker picks one, MarkerBadge wears it on the top left of a picture (setup seats, saved bot lists, Lobby, SeatBadge at the table)
    training.ts          a 1 v 1 win over the champion (this browser hosts the rival bot, no hints) becomes training material: `GET /api/games/{id}/record` then `POST /api/training/wins`, once per game (the stored game's `kept`); every failure (offline, refused) is logged at debug and dropped. TrucoSession calls it when a view arrives with the result
    log.ts               structured logger: ring buffer (window.__trucoLogs), console in dev, batches to POST /api/logs; `log.context` (the game on screen) joins every entry; an offline game's engine lines arrive with source "engine"
    table/debugReport.ts bug reports, for any table game (TableShell records the view it draws): the log, the last view the table drew and an offline game's saved pickle, downloaded from the table menu or `window.__trucoReport()`; `python -m app.games.inspect` reads them. Keyed `{#each}` over cards use `cardKeys` (game.ts): Modo Fiesta repeats faces
    art.ts               artUrl: every static/avatars and static/cards URL carries the art's hash (?v=, from vite.config.ts), since vercel.json caches them for a year (immutable); never write those paths without it
    avatar/preload.ts    fetches and decodes avatar images ahead of time and holds them (the play page preloads the seated characters; Avatar swaps only to decoded images, so señas never flash)
    avatar/avatar.ts     six seat characters + names, señas with their meaning (SENA_NAMES, Anexo C.2) + image paths (Sena/BodySpot match the backend)
    screen.svelte.ts     full screen and installing, touch screens only (computers have the browser's own): `appScreen` (fullscreen, supported, touch, installed (opened from the home-screen icon, decided at start), ios, Chrome's install prompt, dismissed), watchScreen (the layout calls it once), toggleFullscreen (the Fullscreen API; iPhones refuse it, so nothing shows there), install, dismissInstall. ScreenButton (hub and truco home corners, the layout's bar, escoba's score row) and the truco table's menu row toggle it; InstallCard on the hub offers Chrome's prompt, or on an iPhone or iPad the share-menu steps, until "Ahora no"
    icons.ts             menu line icons (Icon.svelte draws them)
    view.ts              layout switches: `off(hidden)` spreads data-off + inert + aria-hidden on a part that stays in the page but is switched off (app.css `[data-off]`: invisible, keeps its room); `cssLength` for sizes given as px or a CSS length (Hand, MyHand and EffectCard take `var(--hand)` and the like)
    eventText.ts         the table's moves in words (describeEvent: banners and the move log; said: what a player says out loud), shared by both table layouts
    i18n.svelte.ts       locale state (es/en: the player's choice, persisted; until they choose, the first of `navigator.languages` the app speaks, else Spanish) + `t(key)`; the homes' corner (HomeCorner: LanguageToggle ES | EN, ThemeToggle, then ProfileChip) and Ajustes > Idioma set it; the shared UI strings are in messages/es.ts (the keys) and messages/en.ts, and a game's own in lib/<id>/messages.ts
    rules/               SECTIONS + es/<slug>.md and en/<slug>.md reglamento pages
packages/                workspace packages (pnpm-workspace.yaml), imported by name, no build step (exports point at the .ts sources); each imports nothing from src/ (tests check)
  lab/                   @juegos/lab: the bot lab for any game (README.md): the LabGame contract (game.ts) a game's adapter implements, duplicate units (runner.ts), worker threads (pool.ts, worker.ts: import the adapter by its module URL), eval.ts, tune.ts, ratings.ts (round robin, Elo misfits, Nash), elo.ts, stats.ts, rng.ts, conformance.ts (checkGame: every adapter's test), testing/highcard.ts (a toy game). Node-only modules: pool, worker; the rest is pure
scripts/generate-cards.mjs   generates suit icons, fósforo, bot badge, stat medallions (ui/stats/<key>.svg), the panels' wood, Modo Fiesta's card smoke, the logo (ignitro.svg, the app's name in the hub's matches), and the app's icon (its name in lit matches and Nocturna's eyes: favicon.svg, and as PNG icons/ and apple-touch-icon.png) through sharp (`pnpm gen-cards`)
scripts/import-art.mjs       imports raster art from ../assets/ (gitignored) as WebP (`pnpm import-art`)
static/
  cards/                 <n>-<suit>.webp (1–12 × 4 suits), comodin-1/2.webp, dorso.webp
  avatars/<character>/<variant>.webp   base + one per seña (9, see avatar.ts VARIANTS) + portrait.webp for avatar selection
  suits/<suit>.svg, ui/fosforo.svg, ui/bot.svg, ui/wood-grain.webp (the walnut grain of .table-panel and the table's floor, a seamless tile painted by `pnpm gen-cards`), ui/smoke.webp (the mask of CardSmoke's smoke); textures are static images at a fixed size, see ../docs/table-design.md), favicon.svg, ignitro.svg (the app's logo)
  manifest.webmanifest   the app is installable (Add to Home screen): opens `display: fullscreen` from its icon (standalone on iPhones), icons/icon-*.png (plain and maskable; the hash in their names is what tells an installed app that its icon changed, and `pnpm gen-cards` writes it here) and apple-touch-icon.png, linked with the iOS tags in app.html
  ui/pattern.webp, audio/*.ogg   page background and sound (`pnpm import-art`; prompts in docs/art-prompts.md parts 3–4)
```

## Conventions

- The table's look and controls follow `../docs/table-design.md` (layers, colours, fixed slots, key hints, its checklist).
  Update it when a UI change breaks one of its rules on purpose, and log UI decisions in `../docs/ui-decisions/`.

- Menus follow progressive disclosure: a page shows the main choice and sensible defaults;
  detail lives one level down in its own page (a MenuRow with a summary of the current value, opening a page with a PageHeader back link).
  Don't add tabs or long forms to a first screen.
  The settings are the exception: every tab is always in sight (`lib/settings/`).

- Use Svelte 5 runes only: `$state`, `$derived`, `$effect`, `$props`.
  Don't use `export let` or `$:`.
- Event handlers are attributes (`onclick={...}`), not `on:click`.
- Pages fetch data in `onMount`/`$effect` through `api` from `$lib/api/client`.
  With SSR off, there are no `+page.server.ts` files and no server load functions.
  `const { data, error } = await api.GET("/api/health")`.
  Use `errorMessage(error)` for display.
- If an API type is missing or stale, run `make gen-api`. Don't hand-write API types.
- Read URL state with `page` from `$app/state` and navigate with `goto` from `$app/navigation`.
- Every user-facing string goes through `t("key")` from `$lib/i18n.svelte`.
  Add the key to both `es` and `en`. Keep game terms (mano, envido, truco, pica-pica, señas...) in Spanish in the English copy.
- Reglamento pages: `lib/rules/es/*.md` is the official text, copied from `docs/reglamento-truco-sepica.md`.
  `en/*.md` is its translation. Keep both in sync. A new page needs an entry in `SECTIONS` whose title matches the file's `# heading`.
- Card, avatar and seña art is raster, made with an image model from `docs/art-prompts.md`: avatar galleries are cut out and aligned by `tools/art/avatars.py`, final sources go in `../assets/avatars/<character>/` and `../assets/cards/` (workflow and review bar in `docs/art-prompts.md`), then run `pnpm import-art`;
  never edit the WebPs in `static/` by hand. Suit icons and small UI art are generated: edit `scripts/generate-cards.mjs` and run `pnpm gen-cards`.
  Use paths from `$lib/cards` and `$lib/avatar/avatar` rather than hard-coding them.
- Tests cover behaviour (logic, rendering, error states), not configuration or content: don't write tests that only check that files, assets or translations exist.
- Layout: the page never grows past the window. Size things from the room there is (flex, grid with `minmax(0, 1fr)`, `clamp()` over `dvh`/`dvw` or container units, `%` of a parent), not fixed pixels or hand-measured offsets;
  give scrolling regions `min-h-0` and their own `overflow-y-auto`.
  One layout per device: a state (open, answering, spectator...) switches a part with `off()` from `$lib/view` or a class/data attribute, never by adding or removing it from the page.
- Style with Tailwind utilities and the shared classes in `app.css`.
  A table's wood, felt, panels and ink are the variables of `lib/look/table.css`, never a colour written by hand: that is what makes every theme reach every game.
  Screens that belong with the game (new game setup, in-game dialogs, key map) use `.theme-table` (remaps white/slate/indigo to the dark wood and amber look, so shared components follow) with `.table-panel` or `.table-glass`;
  don't rely on `indigo` for team colours inside it.
- `src/service-worker.ts` caches the app for offline use (built app, art, Pyodide, filled a few files at a time by `lib/precache.ts`, without the camera's face reader until it is used;
  network first for pages; never the API except the setup page's reads;
  sound as whole files, each `<audio>` range answered from them with a 206;
  a failed fetch answers a network error, never a rejection). It does nothing in dev.
  Asset paths are absolute (`paths.relative: false`) so one cached shell serves every route.
- In dev, the Vite server proxies `/api` to `localhost:8000` (`API_PORT`), or to `BACKEND_URL` under `vercel dev` (the service binding in `vercel.json`).
- Log with `log.info("area.what", { ...flat fields })` from `$lib/log`, never sentences.
  Info and above reach the backend log; API calls are traced with `X-Request-ID` by the client middleware.
  Use `localStorage["log:level"] = "debug"` for more.

## Commands (from frontend/)

- `pnpm test`: Vitest (jsdom, @testing-library/svelte)
- `pnpm lint`: svelte-check + prettier check
- `pnpm build`: static output in `build/`
- `pnpm gen-cards`: regenerate suit icons, fósforo, bot badge, markers, favicon and logo in `static/`
- `pnpm import-art [--partial] [--only hub]`: import card/avatar art from `../assets/` (prompts in `docs/art-prompts.md`)
- `pnpm pyodide`: copy Pyodide from node_modules into `static/pyodide/` (gitignored) for offline games, and make the snapshot of the games already imported that they start from;
  `pnpm dev` and `pnpm build` run it, it keeps files already there and never fails a build (without it, games go through the server)
- `pnpm vosk-model [--from x.zip]`: fetch the small Spanish Vosk model and repack it as `static/models/vosk-model-small-es-0.42.tar.gz` (gitignored) for the voice cantos;
  Vercel's build runs it, and it never fails a build
