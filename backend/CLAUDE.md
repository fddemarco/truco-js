# Backend (FastAPI)

```
app/
  main.py        app factory; routers mounted under /api (the `backend` service on Vercel, see ../vercel.json)
  openapi.py     the API docs' description and tags; Swagger UI at /api/docs, ReDoc at /api/redoc, schema at /api/openapi.json (under /api: only /api/* reaches the backend)
  config.py      Settings (env / ../.env): DATA_DIR, DATABASE_URL, STATE_KEY, TRUST_PROXY, CORS_ORIGINS, logging
  db.py          engine (SQLite in DATA_DIR, migrated on first use; or Postgres from DATABASE_URL, never migrated by the app; a warm instance keeps a few connections open between requests, pinged before use) + migrate (Alembic) + get_session dependency; `python -m app.db migrate|current`
  models.py      SQLModel tables + Read schemas (GameRecord: a signed pickle of a running game with its optimistic `revision`; GameStep: one signed pickled step per row; RateHit: one rate-limited request; all three internal; WinRate: one row of the hand-strength table written by `experiments/win_rates.py`, read as WinRateRead / WinRatePage)
  routers/       one module per resource; each exposes `router` (health, bots, games, logs: frontend log intake, analytics: read-only analytical tables)
  observability.py  structlog setup (console + JSON lines in DATA_DIR/logs/app.jsonl) + request-id middleware
  signing.py     seal/unseal: pickles signed with STATE_KEY's game-state subkey (HMAC-SHA256), checked before unpickling; `subkey(purpose)`: one key per use (game state, client-address hashes); the local key file
  ratelimit.py   per-address rate limits kept in the database (`rate_limited(bucket)` route dependency, LIMITS); a hit is written before it is counted, so parallel requests can't overshoot
  cards/         the decks the card games share. english.py: the English one (EnglishCard, 1 to 13; canasta adds its jokers). The Spanish one: Suit, SpanishCard (1 to 12; a game's card subclasses it with its `numbers`), NUMBERS_40 / NUMBERS_48, new_deck, shuffled. No web or DB imports
  <game>/        a game's rules, one package each (no web or DB imports); what is in it: ../.claude/rules/<game>.md
  games/
    <game>/        that game at the table (session.py, schemas.py, entry.py): ../.claude/rules/<game>.md
    platform.py    TableGame: what every table game shares (seats, tokens, join, host + seat reset, presence, steps, the table's deal timer: deal_at / tick, server bots taking turns), Seat, Step, the errors, now_ms. A game subclasses it and fills the hooks (_can_deal, _deal_wait_ms, _deal, _build_view, _add_steps, _bot_to_act, _bot_move), sets `game` (its id) and `finished`; `as_kind` narrows a loaded game to one kind (404 otherwise)
    session.py     GameSession(TableGame): truco at the table: Match, moves, cantos, señas, client-side bots' state, the deal. Re-exports Seat and Step: stored games and steps name them here
    views.py       per-seat GameView, steps since `since`, card/action model conversions
    setup.py       GameCreate → seats (presets, characters, names), scoring, scoring_info: shared by the router and local.py
    inspect.py     `python -m app.games.inspect report.json`: loads a bug report's saved offline game, of any table game, and prints its state (the game's `describe()`: the platform's seats, clock and events, which truco's GameSession extends with the match, hands, Modo Fiesta and legal moves), a seat's view or the log (`load(report)` for tests); an online report prints the last view drawn, its shared fields and the game's own
    entry.py       GameEntry: what the app needs of a game (its models, session, places, what the API docs say), and how a room's options and people become its create request. Sitter
    catalogue.py   GAMES: every game's ENTRY, found in <game>/entry.py on disk (in the browser too), imported when first asked for
    create.py      the table a create request of any game asks for: shared by the routers, rooms and local.py
    registry.py    running games of any kind, stored only in the database: create(make) stores a new one, run() loads, deals if due, acts, saves (optimistic, retried); sweep of idle games; MAX_LIVE_GAMES cap; MAX_GAMES_PER_CREATOR open games per address
    table_schemas.py  the models every table game shares (GameSpeed, JoinRequest/Joined, TokenRequest, CardModel, EventView, TableSeatView, TableView[S], PartySetupModel, TablePartyView: the card games' Modo Fiesta); imports no game
    party_view.py  TablePartyView from escoba's or chinchón's run (imports no game)
    schemas.py     truco's API models for game setup, actions and views (GameView extends TableView[SeatView]); re-exports table_schemas' names, which pickled games may name here
    examples.py    request examples for /api/docs (every canto, card, seña; tests/test_openapi.py validates them)
    characters.py  Character (the six avatars) + display names, Marker (30 badges worn over a bot's picture; the frontend draws them), assign_characters (no repeats; seats without a wanted character draw a free one at random), team names
    stats.py       PartidoLog (cards dealt + moves) and facts(): the end screen's fun facts; summaries(): each player's own numbers (`GameView.player_stats`, the same for every viewer)
  bots/
    settings.py    BotSettings (card order, envido/truco policies + thresholds, bluff) + 5 PRESETS
    strategy.py    choose_action(hand, settings, rng, seat): local, non-cooperative, strict + interactive
    flor.py        choose_flor: how a flor is sung and answered, by the odds of it being the best
  truco/         game engine (no FastAPI/DB imports)
    config.py      RuleMode (strict | interactive), Format (reglamento | redonda | parejas | parejas_pica_pica | pica_pica) + GameConfig (mode, format → players/partners, señas odds: notice p, leak q, misread e; señas per turn (3) and off-turn señas (off): limits of ours, the reglamento sets none, scoring)
    scoring.py     Scoring: target (malas, pica-pica limit and capping follow it) + points per canto chain (quiero / no quiero; a chain is one family's sequence, defined once; unset = reglamento, no quiero = the querido chain so far) + the table's variants (falta, flor, early_mazo, pica_pica: docs/truco-variants.md); REGLAMENTO
    cards.py       Card (a 40-card SpanishCard), Suit (from app/cards), 40-card deck, truco rank (Anexo A)
    envido.py      tanto, valid envido sequences, envido points (11, Anexo B)
    truco.py       truco ladder (12)
    rounds.py      ronda winner, pardas table (7)
    table.py       seats, teams, reserved numbers, mano, duelo order, 3-3 (or 2-2) physical layout (3, 5, 15.4)
    hand.py        Contest (mano redonda or one duelo) + PicaPicaHand: step API, both modes
    match.py       Match: deals, redonda/pica-pica alternation, 30 cap, reclamos, señas, warnings (19.2), result
    signals.py     Sena catalogue (Anexo C), body spots, SenaSeen (strict), SenaEvent (interactive)
migrations/      Alembic: env.py (target: SQLModel.metadata), versions/ (0001 baseline: idempotent, adopts a database made before Alembic). alembic.ini for the CLI
vercel-build.sh  the backend's Vercel build: production builds run `python -m app.db migrate`
scripts/export_openapi.py   writes ../frontend/openapi.json (used by `make gen-api`)
tests/           pytest; the `client` fixture gives a TestClient on a tmp DATA_DIR
  truco/         engine tests
  bots/          bot strategy tests
```

## Truco engine

- Seats 0..5, play moves right = seat + 1. Team 0 sits at even seats, team 1 at odd ones.
  Same reserved numbers face each other (`facing(seat) = seat + 3`).
  Mano = right of the dealer.
- Step API (shared by UI and RL): `actions_for(seat)`, `apply(action, seat)`, `to_act`, `finished`, `points`.
  `Contest.phase` (`PLAYING`, `ANSWERING`, `DECLARING`, `FINISHED`) decides who acts and the legal moves;
  transitions go through `_enter` (see `docs/state-machine.md`).
  `legal_actions()` and `apply(action)` default to `to_act`. `Match.deal()` starts a mano (and is the cut that closes reclamos), `Match.play(action, seat)` applies one, `Match.sena(event)` records an interactive seña.
- `Action.kind` values are the Spanish expressions (`quiero`, `no_quiero`, `me_voy_al_mazo`, `real_envido`, `son_buenas`...).
- Two rule modes (`GameConfig.mode`), chosen when a tournament or one-off game starts:
  - **Strict** (RL, tight rules): only `to_act` acts, only the player in turn sings, envido is resolved automatically and truthfully, and a seña (`ActionKind.SENA`) is a free action once per turn that each teammate across the table notices with probability `sena_notice_p` (a person, `Contest.people`, always) and each rival across it detects with `sena_leak_q` (in redonda, faces on your own side can't be seen, 14.4) (`Contest.senas_seen(seat)`).
  - **Interactive** (multiplayer, real table, engine as referee): any active player may sing out of turn, and cantos fuera de turno lapse when a card is played.
    Irregular cantos can be objected (`objetar`), and the last canto can be pardoned by agreement.
    Envido is declared by the players with bluffing (`declarar`/`son_buenas`) and checked on `reclamar`.
    Also: `tapar`, `mostrar`, future-duelo concessions, and timed `SenaEvent`s;
    a seña from outside the duelo is interference.
    Client-side bots make señas there too, on their turn of a mano redonda (`bot_senas`, `bot_sena`: no event, no step), and notice a person's by the strict chances (`docs/adr/2026-12-27-a-bots-sena-waits-for-the-person.md`).
- Formats (`GameConfig.format`), each in both modes: `reglamento` (6 seats, redondas alternating with pica-pica, 15.1), `redonda` (6 seats, every mano redonda), `parejas_pica_pica` (4 seats, two against two, redondas alternating with pica-pica as in the reglamento, two duelos between the rivals across the table, who share a number: not in the reglamento, the same rules with two per team), `parejas` (the same with every mano redonda) and `pica_pica` (2 seats, one against one: every mano is one `Contest` of seats 0 and 1 with `hand_kind` pica_pica, scored like a mano, so falta envido is what the leader lacks, not 6;
  no partners, so no señas, strict or timed, and no `nos_vamos_al_mazo`).
  Table helpers that go around the table (`right_of`, `left_of`, `order_from`, `mano_of`, `choose_first_dealer`) and the layout ones (`side`, `across`, `seats_across`, `number_of`, `facing`, `duel_order`) take the number of `players`.
- The deal is automated, so physical incidents (dealing errors, cutting, dropped/lost cards) are not modelled.
- Flor (`Scoring.flor`, `truco/flor.py`, not in the reglamento): `Contest.flor_turn` is a gate over every phase in both modes; the bots answer it in `bots/flor.py`, and a client bot's flor moments are the server's.
- `Contest.truco_calls` is the truco chain sung (a jump left unobjected is its own chain), for its points.
- Points the reglamento leaves open, confirmed by the project owner (each has a test):
  - Raising (retruco/vale cuatro) as an answer counts as accepting the previous level.
  - Envido can't be sung once a truco is querido.

- **Modo Fiesta** (`GameConfig.party`, both modes): the engine calls `Contest.party` / `Match.party` only where a modifier can change something, and every call is skipped when it is None, so normal games are untouched (the party draws from its own `random.Random(seed)`, so deals stay the same).
  To add a modifier, write one class in `party/modifiers/` with `@register`, override the hooks it needs, test it in `tests/truco/test_party.py`, add its rule to `app/bots/party.py` (bots never use a power without one) and its texts and icon to the frontend (`frontend/src/lib/party/catalog.ts`, `icons.ts`).
  Strategy code reads cards through `Contest.seen_hand`, `seen_tanto`, `rank_of` and `real_card`, so bots see a carta trucha by its face like a human.

## Games and multiplayer

- **Layers:** the deck (`app/cards`) and each game's rules (`app/truco`) import no web or database code;
  the platform (`platform.py`, `table_schemas.py`, `characters.py`) imports no game;
  storage (`registry.py`) runs any `TableGame`. `tests/test_layers.py` checks these imports, so a game or the platform can move to its own package.
  It checks every game's package by itself; only one that sits on another game's rules needs saying there.
- **Games:** each one's id is its package's name, and its `ENTRY` (`app/games/<id>/entry.py`, a `GameEntry`) registers it: `catalogue.GAMES` finds them all.
  It imports a game when its entry is first asked for: the server asks for them all as it starts, the browser only for the one it plays, so code that `app/games/local.py` imports must not go over `GAMES.values()` when it loads.
  Every view and `GameRecord.game` carry it. `POST /api/games` creates truco only (`GameCreate.game` is `truco`);
  a game creates its tables at its own route (`POST /api/<game>`) and moves there too, while join, `GET /api/games/{id}` (answers any game's view: a union of the views) and seat reset are shared.
  The routers, the API docs' tags, the union of the views, the rooms' options, the offline tables and the shared tests (`tests/samples.py`) come from the entries, so a new game edits none of them: `../docs/adding-a-game.md`.
  The platform picks a view's steps (`_steps_since`) and seat presence (`Seat.online`).
- `/api/games`: create (`game`, mode, `format` + its seats: 6, 4 for the parejas formats, or 2 for pica_pica, else 422;
  joining a seat the table doesn't have is 409; human or bot, optional character per seat, team names and `scoring`: target + chains;
  tournaments always use the reglamento; returns the id and the `host_token`), `GET /api/games/scoring` (the chains with the reglamento's points), join a seat (name, optional character kept if free;
  returns a token), get the view, act, interactive señas, `/seats/{seat}/reset` (host only).
- Tokens travel in headers, never in URLs: `X-Seat-Token` (a seat's private cards and actions;
  required on moves, optional on GET: none is a spectator) and `X-Host-Token` (seat reset).
  Errors: unknown token 403, missing header 422.
- Abuse limits: creating games, training records and `POST /api/logs` are rate limited per client address (`app/ratelimit.py`, 429 with `Retry-After`);
  the address is X-Forwarded-For's first hop only with `TRUST_PROXY` (default on Vercel).
  No game is created past `MAX_LIVE_GAMES` unfinished ones (503), or when its creator's address already has `MAX_GAMES_PER_CREATOR` (3) open: unfinished and saved in the last `OPEN_GAME_IDLE_S` (10 minutes), so a game left behind soon stops counting (429).
  A game's `creator` is that keyed hash of the address; tests turn the limit off in `conftest.py`.
- **Stateless, for serverless (Vercel):** nothing about a game lives in process memory between requests and nothing runs between them.
  Every game route goes through `registry.run(game_id, fn, since)`: it loads the `GameRecord` (a pickled `GameSession`) and the `GameStep` rows the view can need (after `since`, or from the step before the current mano's deal, `deal_step`), deals if `deal_at` has passed, calls `fn`, and saves if the game changed.
  Saves are optimistic: `UPDATE ... WHERE revision = <loaded>`;
  if another request saved meanwhile, the whole request runs again on the fresh game (up to 3 times, then 409;
  `game.save_conflict`). A refused move saves nothing, except a deal the tick made.
  Steps older than the previous mano's deal are deleted. Rows are pickles signed with `STATE_KEY` (`app/signing.py`) and are unpickled only after the signature checks, so write access to the database can't run code here.
  A row that doesn't verify or no longer unpickles is dropped (`game.restore_failed`, then 404).
  The API refuses to start with `DATABASE_URL` and no `STATE_KEY`;
  locally the key is `DATA_DIR/state.key`. Idle games (`IDLE_TTL_S` since their last save, sooner once finished) are swept with their steps when a game is created (`game.swept`), and so are online games whose seats didn't all fill within `LOBBY_TTL_S` (5 min, `lobby_until` on the row and in the view;
  the first request after it deletes the game and answers 404 `lobby_expired`).
  Conditional polls: the row keeps `view_rev` (bumped by every save that changes what a viewer sees;
  presence alone doesn't) and `wake_at` (`TableGame.wake_at()`: the next deal, the lobby's deadline, chancho's bots' hands).
  `GET /api/games/{id}` sends `ETag` = `view_rev` + a hash of the token, `look` and `since`;
  with a matching `If-None-Match` before `wake_at` it answers 304 after reading only those two columns (`registry.peek`).
  Both answers are `Cache-Control: no-store`: otherwise the browser revalidates its own copy on the app's plain polls, gets a 304 and never marks the seat as seen.
  A game whose view can change by the clock in a new way must add that moment to `wake_at`.
- The deal is the server's: between manos `deal_at` (epoch ms, in the view) is set, 3 s after the mano in strict mode and 6 s in interactive (reclamos stay open until the deal), and the first request after it deals (`GameSession.tick(now)`, called by `registry.run`;
  clients poll every 2 s, spectators too). There is no cut: nobody can deal sooner.
  Tests deal at once with `registry.run(id, lambda g: g.tick(g.deal_at))` or patch `registry.now_ms`.
- Presence: every view or move with a seat token stamps `Seat.last_seen_ms`;
  `SeatView.online` is a bot or a human seen within 20 s. A stamp alone is saved only once it moved 3 s (`PRESENCE_SAVE_MS`), so polls don't write every time, and on the loaded revision without moving it, never retried: a move saved meanwhile wins, and a move never runs again because a poll stamped a seat.
  The host (who created the game) can free a human seat (`reset_seat`): its token stops working and the seat can be joined again from the link, mid-game too.
  A bot move that raises is logged (`game.bot_failed`) and replaced by its first legal move, so a strategy bug never fails the human's request or stalls the table.
  Clients poll the view every 2 s (there is no push: serverless functions can't hold a stream).
  Every move (action or deal) closes a `Step`: its events plus the view of each human seat and a spectator right after it.
  A view carries the steps after the request's `since`; without `since` (arriving), the current mano's steps since the viewer's last move, from `base`.
  Clients show those views as they animate; they never rebuild state from events.
  A device holding every human token is local multiplayer; one token per device is online multiplayer.
- Ending early (`docs/adr/0007-end-games-a-player-left.md`), any game: `TableGame.ended` (an `EndView`: reason `forfeit` | `away` | `host`, the seat to blame, the winning seats), set by `forfeit` (a seat's token), `end` (the host's) or `check_away` (called by `registry.run` before the tick, never offline).
  A joined human who said they left (`leave`, `Seat.left`) or isn't online gets `Seat.forfeit_at` = 30 s from then (`FORFEIT_MS`) while another person is at the table;
  `_seen` clears it; it is in `wake_at` and in the seats of the view.
  An ended game counts as `finished`, deals no more, refuses moves (`_check_running`) and has `to_act` None;
  truco's `match.result` stays None. A game says who plays together with `_side` (default: each seat) and who was eliminated with `_playing`.
  The poll's `X-Other-Seats` stamps the other seats played on the same device.
- Characters: chosen ones are kept (a repeat loses it), the rest take a free one.
  A preset bot is named after its character. Bots aren't saved on the server: a bot seat plays a preset (`bot_preset`), or is a `client_bot` from the browser's roster or team builder.
  Team names are drawn from a list unless given. The view has `team_names`, `mano`, `pie` (§2, the last in the order) and `pies` (each team's last), and `stats` once the partido is over.
  Envido canto events carry `stakes` (quiero per winning team, no quiero);
  `envido_resuelto` carries the `tantos` the table heard (strict: said in turn from the real tantos by `said_in_order`, so a losing tanto is "son buenas" and never revealed, 11.5;
  interactive: declared); `reparto` carries the `hand_kind`.
- Markers: a bot seat wears `SeatSetup.marker`; `SeatView.marker` shows it to every viewer.
  Humans have none.
- Client-side bots (`SeatSetup.kind = "client_bot"` + `client_bot`, a name from the frontend's roster, or `team:<core>@<layer>` from its bot builder;
  any format and mode, Modo Fiesta included, ADR 0010): the seat is a bot (`kind` "bot" in views, joined, online) that the host's browser plays.
  The server's bot (`FALLBACK`) takes its turn only for what the sims can't do (`GameSession._browser_plays`): declaring the envido, pardons, objections, reactions, a power (asked once a turn), and manos `_sim_contest` refuses (a changed `rank`, `tanto` or `hand_winner`, fake or hidden cards, not three cards each: `ManoParty.by_the_book`), whose `BotState` has no `mano`, cards or moves.
  `GameCreated.bot_tokens` gives the host each such seat's token;
  the host's browser reads `GET /{id}/bot` (`BotState`: its dealt cards, the score at the start of the mano or duelo, every move as `[seat, code]` (señas only its own: others' are private), the points, the tantos said by seat, `players`, `seen` (the señas it noticed: `[seat, seña index, ronda]`), its legal codes, and in a pica-pica mano only the duelo in progress with `duel` and `falta`;
  `app/truco/codes.py`, the sim's codes) and moves with `POST /{id}/bot` (`{action: code}`;
  null: the browser's bot can't tell, the server's plays this move).
  A human token there is 403, a move out of turn or illegal 400.
  The table waits while the host is away.
- Training records: `GET /{id}/record` (`TrucoSession.training_record`, any seat's token) gives a finished strict pica-pica partido with the reglamento's canto points in the sim's codes (each mano's dealer, hands and `[seat, code]` moves, recorded as the game is played: `sim_record`);
  `POST /api/training/wins` (`routers/training.py`) replays it with `app/truco/replay.py` (`replay_pica_pica`, which refuses any deal, turn or move the engine wouldn't take) and keeps a win over a bot in `TrainingGame` (`training_game`, unique per `game_id`).
- Bots play right after each human move, while `to_act` is a bot.
  A game starts once every human seat has joined; the first mano is dealt by the table (at `deal_at`) like every other one.
- Seating is a 3-3 table (`table.side`, `across`, `seats_across`): seats 0-1-2 on one side, 3-4-5 continuing around.
  Parejas is 2-2: 0-1 and 2-3, so rivals face each other and partners sit diagonally across.
  A seat's view (`look` on GET and on every POST) only carries the señas of the player across its camera is on, plus its own;
  spectators see none (no card information: no hand, no tanto, no señas).
  `SeatView.played` keeps each seat's cards of the mano (all duelos) until the next deal.

## Analytics

- `GET /api/analytics/win-rates` (behind the access gate) pages the `win_rate` table, one row per format (`pica_pica` | `redonda`), canto and key: envido rows are a `tanto`, truco rows a set of truco `ranks` (strongest first) and the `policy` (the `CardOrder` every player used).
  Each has `by_seat` (win rate at each seat counted from the mano: 2 in pica-pica, 6 in redonda, at the deal), `strength` (their mean), `samples` and `exact`.
  Filters: `format`, `canto`, `policy`, `tanto`, `hand` (three `<number>-<suit>` cards, e.g. `1-espada`: only that hand's tanto and ranks;
  else 422), `min_strength`/`max_strength`; ordered by `strength` (`descending`, default true), `limit` (≤ 500) and `offset`;
  returns `total` and `items`.
- Pica-pica rows are exact (envido by inclusion-exclusion over every rival hand, truco by playing every rival hand per pair of rank signatures;
  `random` branches over every card). Redonda rows are seeded Monte Carlo (`--deals` per signature, `--envido-deals` per tanto), played with the engine's `choose_card`, `round_winner` and `hand_winner`.
  The API never writes them; `make win-rates` replaces an experiment's rows (format + canto + policy).

## Logging

- Structured only: `log = structlog.get_logger("area")`, then `log.info("area.what", key=value, ...)`.
  Event names are dotted and stable; values are fields, never formatted into the message.
- Every request has a `request_id` (from `X-Request-ID` or new), bound to all its lines and echoed in the response.
  Game lines carry `game_id` (and `seat`). `http.request` is the access log (status, duration_ms);
  polling GETs log at debug. Every response says how long the server took (`Server-Timing: app;dur=<ms>`): the table's ping splits a round trip into network and server with it (a cold start's boot comes before it, so it counts as network).
- Settings: `LOG_LEVEL` (INFO), `LOG_FORMAT` (console | json), `LOG_FILE` (true;
  on a read-only filesystem it falls back to the console alone), `LOG_MAX_MB` (5) and `LOG_BACKUPS` (3) for the file's rotation.
  `make dev` rolls the file over before starting (`python -m app.observability rotate`), so each run starts empty and the previous one is `app.jsonl.1`;
  `--reload` restarts don't. Frontend entries arrive via `POST /api/logs` with `source="frontend"` and `session_id`;
  a client field named like a key the server binds (`request_id`) is kept as `client_<key>`.
- Errors: `log.exception(...)` keeps the stack. Tests read logs with `structlog.testing.capture_logs()`.

## Conventions

- Type every route's return value (`-> TeamRead`). FastAPI derives `response_model` and OpenAPI from it, which feeds the frontend types.
- Give every route a `summary=` (`tests/test_openapi.py` checks it) and a docstring for anything a caller must know;
  Swagger UI at `/api/docs` shows both. Keep the people-facing API guide in sync with route changes: `docs/api.md`, or `docs/api/<game>.md` for one game's.
- Use sync `def` routes. They run in a threadpool, and database calls block.
- Errors: `raise HTTPException(status, "message")`. The frontend shows `detail`.
- New router: create `app/routers/<name>.py` with `router = APIRouter(prefix="/<name>", tags=["<name>"])`, then add it to the tuple in `app/main.py`.
- Schema changes (a new table or column, anything): change the model in `models.py`, then `make migration m="..."` (Alembic autogenerate into `migrations/versions/`) and review it: renames come out as drop + add, and data changes are written by hand.
  `tests/test_migrations.py` fails while models and migrations disagree.
  Keep each migration compatible with the code before it (the old deployment serves until the new one is live): add nullable or defaulted columns, and drop in a later release (a version tag, not just a later pull request).
  Never edit a migration that reached `main`. The local SQLite migrates itself on first use;
  production is migrated by its Vercel build (`vercel-build.sh`), never by the app (`db.schema_behind` is logged when the code is ahead).
  Keep queries portable: SQLite locally, Postgres on Vercel (`TEST_DATABASE_URL=... uv run pytest` runs the suite, migrations included, on Postgres).

## Commands (from backend/)

- `uv run pytest -q`, or `uv run pytest tests/truco/test_hand.py -k envido`.
  The whole suite: `make test-api` (`-n auto --dist worksteal`: a process per core, about 1 minute instead of 5;
  one process with `TEST_DATABASE_URL`, whose tables the tests share).
  A test that plays a whole game creates it with `speed: instant` and sends `since` with every request, as the app does: without them it waits for real deals and loads the hand's steps on every request.
- `uv run ruff check --fix . && uv run ruff format .`
- `uv add <pkg>` / `uv add --dev <pkg>`
