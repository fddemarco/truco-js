# API guide

Every route is under `/api`. The interactive docs are part of the API, so they work wherever it runs:

| | Local (`make dev`) | Deployed (Vercel) |
|---|---|---|
| Swagger UI (try requests) | http://localhost:8000/api/docs or http://localhost:5173/api/docs | `https://<domain>/api/docs` |
| ReDoc (read) | http://localhost:8000/api/redoc | `https://<domain>/api/redoc` |
| OpenAPI schema | http://localhost:8000/api/openapi.json | `https://<domain>/api/openapi.json` |

In Swagger UI, each game route has a dropdown of ready-made bodies: every canto, its answers, playing a card and the señas. Open a route, click **Try it out**, pick an example and click **Execute**.

Game terms stay in Spanish in the API as they do in the UI: action kinds are the Spanish expressions (`quiero`, `no_quiero`, `me_voy_al_mazo`). Rule numbers such as (11.4) point into the [reglamento](reglamento-truco.md).

- [Concepts](#concepts)
- [Walkthrough: a pica-pica game with curl](#walkthrough-a-pica-pica-game-with-curl)
- [Cantos and other moves](#cantos-and-other-moves)
- [Modo Fiesta](#modo-fiesta-party-mode)
- [Señas](#señas)
- [Endpoint reference](#endpoint-reference)
- [Errors](#errors)

## Concepts

- **Rule mode** (`mode`, chosen when the game is created):
  - `strict`: only the player in turn acts and sings, the envido is settled automatically and truthfully, and a seña is a move.
  - `interactive`: a real table with the engine as referee. Players sing out of turn, declare their tanto (and may lie), claim (`reclamar`), object to irregular cantos, play face down, and make timed señas.
- **Format** (`format`):

  | Format | Seats | Señas and `nos_vamos_al_mazo`? |
  |---|---|---|
  | `pica_pica` | 2 (1 v 1) | no: there is no partner |
  | `parejas` | 4 (2 v 2, every mano redonda) | yes |
  | `parejas_pica_pica` | 4 (2 v 2, redondas alternating with pica-pica, two duelos a mano) | yes |
  | `redonda` | 6 (3 v 3, every mano redonda) | yes |
  | `reglamento` | 6 (3 v 3, redondas alternating with pica-pica) | yes |

- **Seats** are numbered from 0. Team 0 sits at the even seats and team 1 at the odd ones.
- **Tokens** always travel in headers, never in URLs:
  - `X-Seat-Token` comes from joining a seat. It shows that seat's cards and legal moves, and every move needs it.
  - `X-Account-Token` comes from signing in. It is the player's account. No game asks for it.
  - `X-Host-Token` comes from creating a game. It frees a seat whose player lost their token, and ends the game.
- **The table is polled.** The API is stateless (serverless on Vercel), so nothing happens between requests and nothing is pushed. Clients read `GET /api/games/{id}` about every 2 seconds. Between manos, the view has `deal_at` (epoch ms), and the first request after that time deals. Nobody cuts: the wait is 3 s after a mano in strict mode and 6 s in interactive mode (so a reclamo still has time). A game created with `"speed": "fast"` halves it, and `"instant"` drops it in strict mode (1.5 s in interactive mode). Clients can send a request right at `deal_at` instead of waiting for their next poll.
- **Polls are conditional.** The view comes with an `ETag`. Send it back as `If-None-Match` (with the same token, `look` and `since`) and, while nothing at the table changed and nothing is due, the answer is an empty `304 Not Modified` that doesn't load the game. A 304 doesn't mark your seat as seen, so make a plain poll every few seconds (the app does every 6 s): a seat shows as away 20 s after it was last seen.
- **A new online game has 5 minutes to fill its seats.** Until it starts, the view has `lobby_until` (epoch ms, server clock). After it, the game is deleted and the next request answers `404 lobby_expired`. One address may have 3 games open at once (unfinished and played in the last 10 minutes); a fourth answers 429.
- **A game can end early.** A player forfeits (`/forfeit`), the host ends it (`/end`), or a player leaves and doesn't come back: while someone else is at the table, a player who said they left (`/leave`) or is away gets 30 s, shown as their seat's `forfeit_at` (epoch ms, server clock), and any request with their token stops the wait. The view then has `ended`: `reason` (`forfeit`, `away`, `host`), `seat` (who gave up or left) and `winners` (the seats of the only other side left; empty when several were playing, or when the host ended it). Several seats played on one device send the other seats' tokens in `X-Other-Seats` (commas between them) on `GET`, so none of them shows as away.
- **The view is per seat.** `my_cards`, `my_tanto` and `actions` (your legal moves right now) appear only with your seat token. Everything else is the table as anyone sees it. Send an entry of `actions` back as it is to make that move.
- **Bots** (the presets) play by themselves on the server, right after each human move. Client-side bots (`kind: "client_bot"`) are played by the host's browser through `/api/games/{id}/bot`.

## Walkthrough: a pica-pica game with curl

```sh
# A local server: production's firewall challenges scripts like curl (deployment.md section 7).
API=http://localhost:8000/api

# 1. Create a game: you against a preset bot.
curl -s -X POST $API/games -H 'content-type: application/json' -d '{
  "mode": "strict", "format": "pica_pica",
  "seats": [{"kind": "human", "name": "Franco"}, {"kind": "bot", "bot_preset": "prolijo"}]
}'
# {"id":"QBADpFLL","host_token":"luPJ6F...","bot_tokens":{}}
GAME=QBADpFLL

# 2. Take seat 0. The game starts once every human seat is taken.
curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' \
  -d '{"seat": 0, "name": "Franco"}'
# {"seat":0,"token":"MbSmS7..."}
TOKEN=MbSmS7...

# 3. Look at the table. The first mano is dealt 3 s after the start (6 s in interactive mode).
curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN"
```

The parts of the view worth reading first:

```jsonc
{
  "to_act": 0,                 // whose move it is
  "phase": "answering",        // playing | answering | declaring | finished
  "my_cards": [{"number": 4, "suit": "espada"}, {"number": 12, "suit": "espada"}, {"number": 10, "suit": "basto"}],
  "my_tanto": 24,
  "pending": [{"family": "truco", "chanter": 1, "in_turn": true, "irregular": false}],
  "actions": [                 // your legal moves: send one as it is
    {"kind": "quiero"}, {"kind": "no_quiero"}, {"kind": "retruco"},
    {"kind": "envido"}, {"kind": "real_envido"}, {"kind": "falta_envido"},
    {"kind": "me_voy_al_mazo"}
  ],
  "events": [{"kind": "reparto", "number": 1, "hand_kind": "pica_pica"}, {"seat": 1, "kind": "truco"}],
  "score": [0, 0]
}
```

Here the bot sang truco. The envido goes first (13.6), so answer with envido, then accept the truco and play a card:

```sh
act() { curl -s -X POST $API/games/$GAME/act -H "X-Seat-Token: $TOKEN" \
          -H 'content-type: application/json' -d "$1"; }
act '{"action": {"kind": "envido"}}'
act '{"action": {"kind": "quiero"}}'
act '{"action": {"kind": "jugar", "card": {"number": 4, "suit": "espada"}}}'
```

Every move answers with the new view, after the bots that play next have moved.

## Cantos and other moves

Every move is `POST /api/games/{id}/act` with `X-Seat-Token` and a body `{"action": {...}}`. You can also send `look` (the seat your camera is on) and `since` (the last step you have), as on `GET`.

| Move | `action` | Modes |
|---|---|---|
| Play a card | `{"kind": "jugar", "card": {"number": 1, "suit": "espada"}}` | both |
| Envido / real envido / falta envido | `{"kind": "envido"}`, `{"kind": "real_envido"}`, `{"kind": "falta_envido"}` | both |
| Truco / retruco / vale cuatro | `{"kind": "truco"}`, `{"kind": "retruco"}`, `{"kind": "vale_cuatro"}` | both |
| Flor / contraflor / contraflor al resto | `{"kind": "flor"}`, `{"kind": "contraflor"}`, `{"kind": "contraflor_al_resto"}` | both, at a table with flor |
| Quiero / no quiero | `{"kind": "quiero"}`, `{"kind": "no_quiero"}` | both |
| Me voy al mazo | `{"kind": "me_voy_al_mazo"}` | both |
| Nos vamos al mazo (the whole team) | `{"kind": "nos_vamos_al_mazo"}` | both, with partners |
| Seña | `{"kind": "sena", "sena": "sena_01"}` | strict, with partners (see [Señas](#señas)) |
| Declare your tanto | `{"kind": "declarar", "number": 27}` | interactive |
| Son buenas | `{"kind": "son_buenas"}` | interactive |
| Reclamar (claim the rival lied or broke a rule) | `{"kind": "reclamar"}` | interactive |
| Object to an irregular canto (12.3) | `{"kind": "objetar"}` | interactive |
| Ask for / grant a pardon | `{"kind": "pedir_perdon"}`, `{"kind": "aceptar_perdon"}` | interactive |
| Play face down / show a card | `{"kind": "tapar", "card": {...}}`, `{"kind": "mostrar", "card": {...}}` | interactive |

Suits are `espada`, `basto`, `oro` and `copa`. Numbers run 1–7 and 10–12.

Raising (retruco or vale cuatro) as an answer also accepts the level below it. In strict mode only `to_act` may move, and a move that isn't in your `actions` answers 400. The canto points each chain is worth are in `GET /api/games/scoring`, and a game can change them with `scoring` when it is created.

At a table with flor (`scoring.flor`), whoever holds one must sing it before anything else: that seat is `to_act` and its `actions` are only the flor's, in both modes. The view's `flor` has the flores sung and what they paid, and `rules` the variants the table plays by. Events: `flor`, `contraflor` and `contraflor_al_resto` (`seat`, `stakes`), then `quiero` or `no_quiero`, and `flor_resuelta` (`points`; `seat` and `number`, the best flor, once compared). The rules are in [truco-variants.md](truco-variants.md).

## Modo Fiesta (Party Mode)

A game created with `"party": {}` plays Modo Fiesta ([party-mode.md](party-mode.md)): a hidden deck of up to five modifiers, one revealed at the deal each time the two scores together pass another 10 points. In either rule mode, and with any bots.

```bash
curl -s -X POST $API/games -H 'content-type: application/json' -d '{
  "format": "pica_pica", "seats": [{"kind": "human"}, {"kind": "bot"}],
  "party": {"intensity": "caos", "modifiers": null, "seed": 7}
}'
```

`intensity` is `suave`, `normal` (default) or `caos`; `modifiers` limits the draw to some ids; `seed` draws the same run again. `GET /api/games/party/modifiers` lists the catalogue (id, scope, kind, grant, power, rarity, how many `manos` it lasts).

The view's `party` has the number of `slots`, the `revealed` modifiers (with the `team` that received each, or null for the table, and why: the `score` at the sorteo and the `odds` that team had, null without a sorteo), `next_at` (the combined score of the next reveal; already reached, it waits for the one in play to end), `in_play` (one at a time, null for none: `id`, `kind`, the `team` that has it or null for the table or one each, `manos` it lasts, `manos_left` counting the one on the table, `passive`), each team's unused `charges`, the `effects` powers left on this mano, `face_up` cards (Boca arriba) and, for the viewer only, `peeks` (Espía). A charge is used like any move, from `actions`, on your own turn while nothing waits for an answer, once a ronda:

```jsonc
{"kind": "usar_poder", "power": "robo", "card": {"number": 4, "suit": "copa"}, "target": 1}
{"kind": "usar_poder", "power": "comodin_blanco", "card": {...}, "suit": "oro"}
{"kind": "usar_poder", "power": "comodin_negro", "card": {...}, "number": 1}
{"kind": "usar_poder", "power": "espia", "target": 1}
{"kind": "usar_poder", "power": "carta_falsa", "card": {...}, "number": 7, "suit": "oro"}
{"kind": "usar_poder", "power": "desafiar", "target": 1}
```

Some powers wait for another player's answer: the view's `party.reaction` (`seat`, `power`) names who answers, that seat is `to_act`, and its only `actions` are the reaction's: `{"kind": "usar_poder", "power": "rebobinar"}`, a card to give (`pase_entre_socios`, `pasala`), or `"pasar"`. The view also has `flor` (the flor scored at the deal), `challenges` (each `desafiar`: who, at whom, caught or not, the points) and `falsas` (how many cartas falsas each team holds, never which).

Cards carry what a power did to them, for the viewer: `effect` (`robo`, `cambio`, `comodin`, `barajar`, `espia`, `ancho`, `oculta`, `falsa`, `desenmascarada`, `pase`, `pasala`, `boca_arriba`) and, on your own carta falsa, `shown_as` (the face the table sees). A carta oculta on the table is `{"number": 0, "suit": "", "effect": "oculta"}` for everyone but its owner until its ronda closes.

Events: `modificador` (a reveal: `power`, `team`, and `points`, the score after it), `usar_poder` (`seat`, `power`, `target`; the cards it moved stay private; a carta falsa has no `seat`, only its `team`), `flor_fiesta` (`team`, `points`, `number` the best flor), `desafio` (`seat`, `target`, `upheld`, `number` the sanction), `carta_trucha` (a fake card was played: `card` is the real one) and `carta_oculta` (turned up: `card`). With Carta trucha on, `my_cards`, `my_tanto` and your `actions` show a trucha by its fake face; send it back as you see it.

## Señas

Señas (Anexo C) only exist with partners, in every format but `pica_pica`. In `pica_pica` every seña answers 400.

| `sena` | Card it shows | Gesture | `spot` |
|---|---|---|---|
| `sena_01` | ancho de espadas | raise both eyebrows | `cejas` |
| `sena_02` | ancho de bastos | wink the right eye | `ojo_derecho` |
| `sena_03` | siete de espadas | mouth corner to the right | `comisura_derecha` |
| `sena_04` | siete de oros | mouth corner to the left | `comisura_izquierda` |
| `sena_05` | a three | bite the lower lip | `labio_inferior` |
| `sena_06` | a two | pucker the lips (kiss) | `labios` |
| `sena_07` | ancho falso | open the mouth slightly | `boca` |
| `sena_12` | good envido | wrinkle the nose | `nariz` |

How a seña is made depends on the mode:

- **Strict mode: a move.** `POST /api/games/{id}/act` with `{"action": {"kind": "sena", "sena": "sena_01"}}`. It is free (it doesn't pass the turn), up to 3 per seat between two moves of the game, and only when it is your turn. The legal ones appear in `actions`. A person across always notices a partner's, a bot does with some probability, and each rival across may catch it. What your seat noticed is in the view's `senas_seen` (`[{seat, sena, ronda}]`); the app shows each one when you turn to who made it.

  ```sh
  act '{"action": {"kind": "sena", "sena": "sena_01"}, "look": 2}'
  ```

- **Interactive mode: timed.** `POST /api/games/{id}/sena` with the gesture, where on the face it is made, and how long it is held (100–5000 ms). `target` (optional) is the partner it is meant for. Every seat whose camera is on you sees it live in the view's `senas` while it lasts. The `look` you send is kept, and every view's `looks` lists, per seat, the player across each human is looking at (bots and humans who haven't sent one: `null`; empty outside interactive 2 v 2 and 3 v 3), so the table shows who can see whose señas. Bots notice a timed seña by the strict mode's probabilities, and the ones they make reach you in `senas_seen`, as in strict mode. A seña made from outside the current duelo de pica-pica is interference (15.6) and earns a warning.

  ```sh
  curl -s -X POST $API/games/$GAME/sena -H "X-Seat-Token: $TOKEN" \
    -H 'content-type: application/json' \
    -d '{"sena": "sena_01", "spot": "cejas", "duration_ms": 800, "target": 2, "look": 2}'
  ```

To try señas, create a parejas game with you and three bots:

```sh
curl -s -X POST $API/games -H 'content-type: application/json' -d '{
  "mode": "interactive", "format": "parejas",
  "seats": [{"kind": "human"}, {"kind": "bot"}, {"kind": "bot"}, {"kind": "bot"}]
}'
```

## Endpoint reference

### Health

| Method and path | What it does |
|---|---|
| `GET /api/health` | `{"status": "ok"}` |

### Games

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `GET /api/games/scoring` | | | the canto chains with the reglamento's points, and the default `target` (30) |
| `GET /api/games/party/modifiers` | | | the Modo Fiesta catalogue |
| `POST /api/games` | | `GameCreate` (truco): `game` (`truco`, the default; other games have their own create route), `mode`, `format`, `seats`, optional `scoring`, `team_names`, `speed` (`normal`, `fast`, `instant`) `party`, and `deals` (a lesson's fixed cards, below) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/games/{id}/join` | | `{"seat": 0, "name": "...", "character": "roca"}` (name and character optional) | `{seat, token}` |
| `GET /api/games/{id}?look=&since=` | `X-Seat-Token` (optional: without it you are a spectator, who sees the game as played with no card information: no hand, no tanto, no señas) | | the view of any game: `game` says which (truco's is a `GameView`, any other's its own) |
| `POST /api/games/{id}/act` | `X-Seat-Token` | `{"action": {...}, "look": 2, "since": 14}` | the view |
| `POST /api/games/{id}/sena` | `X-Seat-Token` | `{"sena", "spot", "duration_ms", "target"}` | the view |
| `POST /api/games/{id}/seats/{seat}/reset` | `X-Host-Token` | | the view. The seat's token stops working and the seat can be joined again |
| `POST /api/games/{id}/forfeit` | `X-Seat-Token` | | the view, with `ended`. This player's side loses |
| `POST /api/games/{id}/leave` | `X-Seat-Token` | | 204. The player closed the table: the others wait 30 s for them |
| `POST /api/games/{id}/end` | `X-Host-Token` | | the view, with `ended`. Nobody wins |
| `GET /api/games/{id}/bot` | `X-Seat-Token` (a client bot's) | | `BotState`: the bot's cards and every move, in the sim's integer codes. In a pica-pica mano it is the duelo in progress (`duel`, its two seats; `falta`, the fixed 6; elsewhere 0 is the reglamento's, -1 what its winner lacks, any other number what it is worth). `mates`: the cards dealt to each partner that is a client bot too, by seat (never a person's; empty in a duelo). `flor`: a flor was sung, so the mano has no envido left. `mano` is null when there is nothing for the browser's bot to play |
| `POST /api/games/{id}/bot` | `X-Seat-Token` (a client bot's) | `{"action": 12}` (a sim code from `legal`, or null to have the server's bot play this move), optionally `then`: the tokens of your other client bots | `BotState`; when the turn passes to a bot in `then`, `next` has that bot's `BotState` |
| `GET /api/games/{id}/record` | `X-Seat-Token` (any seat's) | | `TrainingRecord`: the finished partido in the sim's codes (each mano's dealer, both hands, every move), for strict pica-pica with the reglamento's canto points (403 otherwise, 400 while it runs). What the next route takes |

#### Rooms

Where an online game of any kind is set up with other people ([ADR 0011](adr/0011-a-room-becomes-its-game.md), [0012](adr/0012-one-room-for-every-game.md)). A room's id is its game's: share it, and poll `GET /api/games/{id}` with your token. Until the host starts, the answer is a `RoomView` (`room: true`): `places` (how many play), `options`, and in `seats` everyone here, each with an `id`, their `place` (null: waiting, with no place) and whether they are the `host`. With `teams: true` the even places are one team and the odd ones the other; else everyone plays alone. After that it is the game's view, for the same token. All of these take `X-Seat-Token`, except creating and joining.

| Endpoint                                  | Who                  | Body                                                                                    | Answer                                                   |
| ----------------------------------------- | -------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `POST /api/rooms`                         | anyone               | `{"options": {...}, "name", "character"}`; `options` as below  | 201 `{id, token}`; its creator is the host               |
| `POST /api/rooms/{id}/join`               | anyone               | `{"name", "character"}`                                                                 | `{id, token}`. 409 once started, or with 10 people       |
| `PUT /api/rooms/{id}/options`             | host                 | `options`                                                                               | the room                                                 |
| `POST /api/rooms/{id}/move`               | host                 | `{"member": "<id>", "place": 2}`                                                        | the room. Whoever was there takes the other's place      |
| `POST /api/rooms/{id}/shuffle`            | host                 |                                                                                         | the room, with everyone in a random place                       |
| `PUT /api/rooms/{id}/bots`                | host                 | `{"bots": [{"place": 1, "kind": "client_bot", ...}]}`, each a bot seat with its `place` | the room                                                 |
| `DELETE /api/rooms/{id}/members/{member}` | host                 |                                                                                         | the room, without that person or bot                     |
| `POST /api/rooms/{id}/start`              | host                 | `{"bots": [...]}` for the free places                                                   | `{host_token, bots}`: `bots` has the `{token, name}` of the client-side bots, by seat. 400 if a place is still free |
| `GET /api/rooms/{id}/started` | host | | the same answer, once started |
| `POST /api/rooms/{id}/again`              | anyone who was in it |                                                                                         | the room again, once the game is over                    |

`options` always names its `game`, which a room keeps, and has that game's create body without `seats`. Truco's are `format`, `mode`, `scoring`, `team_names`, `speed`, `party`; any other game's are in its own file, [api/](api/).

A bot is `{"place": 1, "kind": "bot"}` with a `bot_preset` (truco) or a `level` (`facil`, `normal`, `dificil`: the others), or `{"place": 1, "kind": "client_bot", "client_bot": "<name>"}`, which the host's browser plays (escoba's and chinchón's, besides truco's). `seats[].bot` says which: `preset:<key>`, `level:<level>` or the `client_bot`.

A room closes 5 minutes after it was created (404 `lobby_expired`). `POST /api/games/{id}/leave` frees your place 8 seconds later unless you come back.

A seat in `POST /api/games`:

```jsonc
{"kind": "human", "name": "Franco", "character": "roca"}
{"kind": "bot", "bot_preset": "envidioso", "marker": "estrella"}   // a preset (GET /api/bots/presets)
{"kind": "client_bot", "client_bot": "<name from the frontend's roster>"}  // any format and mode
```

`deals` gives a lesson its cards instead of a shuffled mazo: `{"dealer": 1, "manos": [[[0, 1, 2], [3, 4, 5]]], "match_point": null}`, with seat 0's three cards and then seat 1's, as the codes of `app/truco/codes.py`. After the last mano the mazo is shuffled, and `match_point` is dealt instead once somebody is one point away. Only for one person against a bot, one against one and strict: anything else answers 422, and a room can't ask for it.

Characters: `tiburon`, `maniaca`, `roca`, `novato`, `calculadora`, `fanfarron`, `cabulera`, `sombra`, `cazadora` and `voltio`. Without one, each seat draws a free one at random. `scoring` is `{"target": 15, "chains": [{"chain": ["envido", "envido"], "quiero": 5}]}`, and anything left out plays as the reglamento. It also takes the variants of [truco-variants.md](truco-variants.md): `flor` (`true`), `falta` (`reglamento`, `puntero`, `partido`), `early_mazo` (1 or 2) and `pica_pica` (`suma`, `diferencia`).

### The other games

Each has a create route, `POST /api/<game>`, and a move route, `POST /api/<game>/{id}/play`, with its own bodies and view. They are described in a file per game, named by its id, in [api/](api/).

### Bots

| Method and path | Headers | What it does |
|---|---|---|
| `GET /api/bots/presets` | | The local bot presets (`prolijo`, `envidioso`, `cauteloso`, `mentiroso`, `ahorrativo`) with their settings |

### Training

When a player beats the champion bot one against one, the browser sends the partido here to keep it as training material for stronger bots (`frontend/src/lib/training.ts`; with no network it just isn't sent). The server replays the record with the engine before keeping it, so it only stores partidos that happened by the rules and that the player won.

| Method and path | What it does |
|---|---|
| `POST /api/training/wins` | Keep a partido won against a bot: the body is the `TrainingRecord` from `GET /api/games/{id}/record`. Answers `{id, game_id, bot, created_at}`; the same `game_id` again answers the row already kept. 422 when there's no bot, the record doesn't replay, or the seat didn't win by that score. The rows are in the `training_game` table |

```sh
REC=$(curl -s $API/games/$GAME/record -H "X-Seat-Token: $TOKEN")
curl -s -X POST $API/training/wins -H 'content-type: application/json' -d "$REC"
```

### Accounts

Off for everyone [until there is a server](adr/2026-12-29-one-purchase-and-no-server.md). Where the accounts are on, every player [signs in](adr/2026-12-28-everyone-signs-in-before-the-first-game.md) with Google, and has their fósforos and things kept here ([why](adr/2026-12-28-players-sign-in-with-google-and-the-server-keeps-their-fosforos.md)). All of it answers 503 where `GOOGLE_CLIENT_ID` isn't set. The account is `{fosforos, items, gifts}`, the last two lists of ids.

| Method and path | Headers | What it does |
|---|---|---|
| `POST /api/account/sign-in` | | Sign in: `{id_token}`, Google's. Answers `{token, account}`. The first time, it makes the account, which starts with 200 fósforos |
| `POST /api/account/gifts` | `X-Account-Token` | Say every gift the phone knows of: `{gifts: [ids]}`. Pays those that weren't, once each, and answers the account. With an empty list, it only reads it |
| `POST /api/account/spend` | `X-Account-Token` | Pay: `{kind, what, fosforos}`. `kind` is `item` (`what` is its id, and `fosforos` its price), or `wait` or `rename` (`what` is an id made up for this payment). The same `kind` and `what` are paid once. Answers the account, or 409 |
| `POST /api/account/sign-out` | `X-Account-Token` | End this device's token (204) |
| `DELETE /api/account` | `X-Account-Token` | Delete the account and all it had, for good (204) |
| `GET /api/account/deletion` | | The web page to delete it from, without the app |
| `POST /api/account/deletion` | | What that page sends: `{id_token}`. 204, or 404 if that Google account has none here |

### Analytics

`GET /api/analytics/win-rates` pages the hand-strength table computed offline by `make win-rates`. The filters are `format` (`pica_pica`, `redonda`), `canto` (`envido`, `truco`), `policy`, `tanto`, `hand` (repeat it three times: `hand=1-espada&hand=7-oro&hand=4-copa`), `min_strength`, `max_strength`, `descending`, `limit` (up to 500) and `offset`. Until the experiment has run against that database, the table is empty.

```sh
curl -s "$API/analytics/win-rates?format=pica_pica&hand=1-espada&hand=7-oro&hand=4-copa"
```

### Logs

`POST /api/logs` is where the browser ships its log entries (`{"session_id", "entries": [{ts, level, event, fields}]}`). You don't need it to test.

## Errors

The body is `{"detail": "..."}`, and the UI shows `detail`.

| Status | When |
|---|---|
| 400 | A move that isn't legal now (`... is not legal for seat 0 now`), or a seña the mode or format doesn't allow |
| 401 | An unknown or expired account token, or a Google ID token that isn't good |
| 403 | An unknown seat, host or bot token |
| 404 | Unknown game (finished and idle games are swept) |
| 409 | Not enough fósforos, a price that changed, a seat that is taken or doesn't exist or a save that lost a race three times |
| 422 | A body that doesn't validate, a missing token header, or seats that don't fit the format |
| 429 | Rate limited (creating games, training records, signing in, logs; see `Retry-After`), or this address already has 3 games open (unfinished and played in the last 10 minutes) |
| 503 | Too many games running, no accounts on this server, or Google can't be asked |

