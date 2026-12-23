# API guide

Every route is under `/api`. The interactive docs are part of the API, so they work wherever it runs:

| | Local (`make dev`) | Deployed (Vercel) |
|---|---|---|
| Swagger UI (try requests) | http://localhost:8000/api/docs or http://localhost:5173/api/docs | `https://<domain>/api/docs` |
| ReDoc (read) | http://localhost:8000/api/redoc | `https://<domain>/api/redoc` |
| OpenAPI schema | http://localhost:8000/api/openapi.json | `https://<domain>/api/openapi.json` |

In Swagger UI, each game route has a dropdown of ready-made bodies: every canto, its answers, playing a card and the señas. Open a route, click **Try it out**, pick an example and click **Execute**.

Game terms stay in Spanish in the API as they do in the UI: action kinds are the Spanish expressions (`quiero`, `no_quiero`, `me_voy_al_mazo`). Rule numbers such as (11.4) point into the [reglamento](reglamento-truco-sepica.md).

- [Concepts](#concepts)
- [Walkthrough: a pica-pica game with curl](#walkthrough-a-pica-pica-game-with-curl)
- [Cantos and other moves](#cantos-and-other-moves)
- [Señas](#señas)
- [Endpoint reference](#endpoint-reference)
- [Errors](#errors)
- [Experiments that are not endpoints](#experiments-that-are-not-endpoints)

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

## Modo Fiesta (Party Mode)

A game created with `"party": {}` plays Modo Fiesta ([party-mode.md](party-mode.md)): a hidden deck of up to five modifiers, one revealed at the deal each time the two scores together pass another 10 points. Either rule mode; no client-side bots for now (422 otherwise).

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

Events: `modificador` (a reveal: `power`, `team`, and `points`, the score after it), `usar_poder` (`seat`, `power`, `target`; the cards it moved stay private; a carta falsa has no `seat`, only its `team`), `flor` (`team`, `points`, `number` the best flor), `desafio` (`seat`, `target`, `upheld`, `number` the sanction), `carta_trucha` (a fake card was played: `card` is the real one) and `carta_oculta` (turned up: `card`). With Carta trucha on, `my_cards`, `my_tanto` and your `actions` show a trucha by its fake face; send it back as you see it.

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

- **Strict mode: a move.** `POST /api/games/{id}/act` with `{"action": {"kind": "sena", "sena": "sena_01"}}`. It is free (it doesn't pass the turn), up to 3 per seat between two moves of the game, and only when it is your turn. The legal ones appear in `actions`. Each partner across the table notices it with some probability, and each rival across may catch it. What your seat noticed is in the view's `senas_seen` (`[{seat, sena, ronda}]`).

  ```sh
  act '{"action": {"kind": "sena", "sena": "sena_01"}, "look": 2}'
  ```

- **Interactive mode: timed.** `POST /api/games/{id}/sena` with the gesture, where on the face it is made, and how long it is held (100–5000 ms). `target` (optional) is the partner it is meant for. Every seat whose camera is on you sees it live in the view's `senas` while it lasts. The `look` you send is kept, and every view's `looks` lists, per seat, the player across each human is looking at (bots and humans who haven't sent one: `null`; empty outside interactive 2 v 2 and 3 v 3), so the table shows who can see whose señas. A seña made from outside the current duelo de pica-pica is interference (15.6) and earns a warning.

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
| `POST /api/games` | | `GameCreate` (truco): `game` (`truco`, the default; other games have their own create route), `mode`, `format`, `seats`, optional `scoring`, `team_names`, `speed` (`normal`, `fast`, `instant`) and `party` | 201 `{id, host_token, bot_tokens}` |
| `POST /api/games/{id}/join` | | `{"seat": 0, "name": "...", "character": "roca"}` (name and character optional) | `{seat, token}` |
| `GET /api/games/{id}?look=&since=` | `X-Seat-Token` (optional: without it you are a spectator, who sees the game as played with no card information: no hand, no tanto, no señas) | | the view of any game: `game` says which (truco's `GameView`, escoba's `EscobaView`, chinchón's and conga's `ChinchonView`, chancho va's `ChanchoView`, casita robada's `CasitaView`, canasta's `CanastaView`, dominó's `DominoView`, Letrero's `PalabrasView`, generala's `GeneralaView`, batalla naval's `NavalView`, poker's `PokerView`) |
| `POST /api/games/{id}/act` | `X-Seat-Token` | `{"action": {...}, "look": 2, "since": 14}` | the view |
| `POST /api/games/{id}/sena` | `X-Seat-Token` | `{"sena", "spot", "duration_ms", "target"}` | the view |
| `POST /api/games/{id}/seats/{seat}/reset` | `X-Host-Token` | | the view. The seat's token stops working and the seat can be joined again |
| `POST /api/games/{id}/forfeit` | `X-Seat-Token` | | the view, with `ended`. This player's side loses |
| `POST /api/games/{id}/leave` | `X-Seat-Token` | | 204. The player closed the table: the others wait 30 s for them |
| `POST /api/games/{id}/end` | `X-Host-Token` | | the view, with `ended`. Nobody wins |
| `GET /api/games/{id}/bot` | `X-Seat-Token` (a client bot's) | | `BotState`: the bot's cards and every move, in the sim's integer codes. In a pica-pica mano it is the duelo in progress (`duel`, its two seats; `falta`, the fixed 6). `mano` is null when there is nothing for the browser's bot to play |
| `GET /api/games/{id}/sim` | `X-Seat-Token` (any seat's) | | `BotState` for the caller's own seat, at any table: what assisted mode asks the champion bot about |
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

`options` always names its `game`, which a room keeps, and has that game's create body without `seats`:

| `game`     | Options                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------ |
| `truco`    | `format`, `mode`, `scoring`, `team_names`, `speed`, `party`                                       |
| `escoba`   | `format`, `target`, `assisted`, `speed`, `party`                                                  |
| `chinchon` | `players` (2 to 4), `deck`, `limit`, `menos_diez`, `reenganche`, `assisted`, `speed`, `party`      |
| `conga`    | `players` (2 to 4), `deck`, `limit`, `reenganche`, `assisted`, `speed`                             |
| `chancho`  | `players` (3 to 6), `eliminacion`, `assisted`, `speed`                                            |
| `casita`   | `players` (2 to 4), `target`, `assisted`, `speed`                                                  |
| `canasta`  | `format`, `target`, `assisted`, `speed`                                                           |
| `domino`   | `format`, `target`, `assisted`, `speed`                                                           |
| `palabras` | `players` (2 to 4), `lengua` (`es`, `en`), `assisted`, `speed`                                     |
| `generala` | `players` (2 to 6), `doble`, `assisted`, `speed` |
| `naval` | `tiros` (`uno`, `repite`, `salva`), `fleet` (`clasica`, `cuaderno`), `touching`, `assisted`, `speed` |
| `poker` | `players` (2 to 6), `stack`, `pace`, `assisted`, `speed` |

A bot is `{"place": 1, "kind": "bot"}` with a `bot_preset` (truco) or a `level` (`facil`, `normal`, `dificil`: the others), or `{"place": 1, "kind": "client_bot", "client_bot": "<name>"}`, which the host's browser plays (not in conga, chancho, casita, canasta, dominó, palabras, generala, naval or poker). `seats[].bot` says which: `preset:<key>`, `level:<level>` or the `client_bot`.

A room closes 5 minutes after it was created (404 `lobby_expired`). `POST /api/games/{id}/leave` frees your place 8 seconds later unless you come back.

A seat in `POST /api/games`:

```jsonc
{"kind": "human", "name": "Franco", "character": "roca"}
{"kind": "bot", "bot_preset": "envidioso", "marker": "estrella"}   // a preset (GET /api/bots/presets)
{"kind": "client_bot", "client_bot": "<name from the frontend's roster>"}  // any format and mode
```

Characters: `tiburon`, `maniaca`, `roca`, `novato`, `calculadora`, `fanfarron`, `cabulera`, `sombra`, `cazadora` and `voltio`. Without one, each seat draws a free one at random. `scoring` is `{"target": 15, "chains": [{"chain": ["envido", "envido"], "quiero": 5}]}`, and anything left out plays as the reglamento.

### Escoba de 15

Joining, the view, seat resets and ending early are the routes above, for every game. Escoba adds two:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/escoba` | | `EscobaCreate`: `format` (`parejas` 2 v 2, `mano_a_mano`, `tres`, `cuatro`), `target` (15, 21 or 30), `seats` (one per player: `{"kind": "human", "name"}`, `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}` or `{"kind": "client_bot", "client_bot": "pimc"}`, below), `speed`, `assisted` (default false: hints, below), `party` (Modo Fiesta, below) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/escoba/{id}/play` | `X-Seat-Token` | `{"card": {"number": 7, "suit": "oro"}, "take": [{"number": 5, "suit": "copa"}, {"number": 3, "suit": "basto"}], "since": 14}` (an empty `take` drops the card) | the view (`EscobaView`) |

The view has the table cards, your hand (`my_cards`), your legal `moves` (each a card and what it lifts; send one as it is), `piles`, `escobas` and the cards `lifted` per team this hand (lifting is done face up), `last_taker`, `stock`, `dealer`, and `last_count`, the last hand's count (cards, oros, siete de oro, setenta, escobas). Events: `reparto`, `muestra`, `jugar` (`cards`: what it lifted), `escoba`, `resto`, `fin_mano` and `resultado`. The rules are [docs/reglamento-escoba-15.md](reglamento-escoba-15.md).

A `client_bot` seat (escoba or chinchón) is a bot of the frontend's roster that the host's browser plays: the create answer's `bot_tokens` holds its seat's token, and the browser plays it like a person, through the view and the play route with that token (a bot seat's view carries no `steps`). The server never moves it.

Modo Fiesta (escoba or chinchón, [party-mode.md §11](party-mode.md#11-escoba-and-chinchón)): `"party": {"intensity": "suave" | "normal" | "caos"}` on create (server bots only: a `client_bot` seat is refused, 422). The view then has `party`: `slots` (the hidden deck's size), `revealed` (each `id`, `side`: the team or seat that got it, null for the table, and `at`), `progress` and `next_at` (escoba: combined points; chinchón: hands played), the `stage` in play with `stage_hands` left, and the `permanents`. Each reveal is a `modificador` event (`power`; escoba's `team`, chinchón's `seat`, the side) at the head of the deal's events, with the score after it in `points`. Escoba's `open_hands` holds every seat's cards while A la vista is in play; chinchón's Segunda vida brings a player back with a `reenganche` event whose `power` is `segunda_vida`.

An `assisted` partida (escoba or chinchón) says so in the view (`assisted`), and on a human seat's turn its view carries `hint`: one of its `moves`, the one a `dificil` bot would make (escoba: the card and what it lifts; chinchón: where to draw from, then the card to throw or cut with). The hint has its own dice, so asking for it twice gives the same move and the partida's deals don't change.

```sh
GAME=$(curl -s -X POST $API/escoba -H 'content-type: application/json' \
  -d '{"format": "mano_a_mano", "target": 15, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq '{table, my_cards, moves}'
```

### Chinchón

Chinchón adds two routes too:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/chinchon` | | `ChinchonCreate`: `seats` (2 to 4: `{"kind": "human", "name"}`, `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}` or `{"kind": "client_bot", "client_bot": "heur"}`), `deck` (50 with two comodines, 48 or 40), `limit` (100 or 101), `menos_diez` (default true), `reenganche` (default false), `speed`, `assisted` (default false: hints, below), `party` (Modo Fiesta, below) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/chinchon/{id}/play` | `X-Seat-Token` | `{"kind": "robar", "source": "mazo" \| "pozo"}`, `{"kind": "tirar", "card": {"number": 12, "suit": "espada"}}` or `{"kind": "cortar", "card": ...}`, each with `since` | the view (`ChinchonView`) |

A comodín is `{"number": 1 or 2, "suit": "comodin"}`. The view has the `pozo`'s top card, `pozo_size` and the whole pile (`pozo_cards`, its top last: every card in it was thrown face up), the cards each seat took from the pozo and still holds (`known`), the cards left in the mazo (`stock`), your hand (`my_cards`) and how it splits into juegos (`arrangement`: `melds`, `loose`, `points`), the card you just drew (`drawn`), your legal `moves` (a cut's with the `points` it leaves and whether it is a `chinchon`), each seat's `score`, `out` and `rejoined`, and `last_hand`: how everyone laid down (juegos, cards added to others' juegos, loose cards, points). Events: `reparto`, `robar` (`source`; `card` only from the pozo), `tirar`, `rearmar`, `cortar`, `chinchon`, `fin_mano`, `eliminado`, `reenganche` and `resultado`. The rules are [docs/reglamento-chinchon.md](reglamento-chinchon.md).

```sh
GAME=$(curl -s -X POST $API/chinchon -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "dificil"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/chinchon/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "robar", "source": "mazo"}' | jq '{my_cards, arrangement, moves}'
```

### Conga

Conga is chinchón's sibling and is played at the same table: the move is a `ChinchonPlay` and the view a `ChinchonView` with `game` `conga` (`chinchon` in a move, in `last_hand` and as an event is then a conga: seven cards in one escalera with no comodín). Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/conga` | | `CongaCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `deck` (40, the default, or 48, with the as de oros as comodín; or 50, with two), `limit` (70, 100 or 150), `reenganche` (default true), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/conga/{id}/play` | `X-Seat-Token` | as chinchón's | the view (`ChinchonView`) |

The as de oros is always `{"number": 1, "suit": "oro"}`, and is the comodín unless `deck` is 50. The mano opens the hand: eight cards, `phase` `tirar`, no `pozo` and no `drawn`. `cut_blocked` says why a hand with 5 or fewer loose may not cut on your turn: `vuelta` (the first round), `comodines` (you hold both) or `limite` (you would end over the limit). The rules are [docs/reglamento-conga.md](reglamento-conga.md).

```sh
GAME=$(curl -s -X POST $API/conga -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "dificil"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq '{phase, my_cards, arrangement, moves, cut_blocked}'
```

### Chancho va

Chancho va is a race: everyone chooses at once and the first hand down starts five seconds for the rest. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/chancho` | | `ChanchoCreate`: `seats` (3 to 6: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `eliminacion` (default false: whoever completes CHANCHO is out and the rest play on), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/chancho/{id}/play` | `X-Seat-Token` | `{"kind": "pasar", "card": {"number": 3, "suit": "oro"}}` (the card you pass to the left; send another to change it until everyone has chosen, V4.3) or `{"kind": "chancho", "reaction_ms": 420}` (put your hand down), each with `since` | the view (`ChanchoView`) |

The view has your four cards (`my_cards`), the card you chose (`my_choice`), whether cards are still being passed (`passing`) and how many passes went round (`passes`), the numbers in play (`numbers`: one per player), each seat's `letters`, `out`, `chose` and `planted` (a hand on the table), and `race` while one runs: the first hand down (`first`), its time (`at`) and the `deadline`; `deal_at` is that deadline, so ask for the view then. `reaction_ms` is how long you took since your screen first showed another hand down: the server puts your hand at the first one's time plus that (at least 150 ms, never later than when it arrives), so polling and the network don't count against you; with no race on, it is ignored. Between rounds `last_round` says who gathered four (`first`, `number`) or went down en falso (`falsa`), every hand in `order` with its `ms` after the first, and who got a letter (`letters`); at the end `chanchos` (whoever completed the word) and, with eliminación, the `winner`. A bot's choice is hidden: a bot holding four shows as having chosen. Events: `reparto`, `pase`, `chancho` (`number`), `mano` (`number`: ms after the first), `falsa`, `letra` (`number`: the letters it now has), `eliminado` and `resultado`. Assisted, the view's `hint` is the card a `dificil` bot would pass, or `chancho: true` when your hand should go down. The rules are [docs/reglamento-chancho-va.md](reglamento-chancho-va.md).

```sh
GAME=$(curl -s -X POST $API/chancho -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}, {"kind": "bot", "level": "dificil"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
CARD=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c '.my_cards[0] | {number, suit}')
curl -s -X POST $API/chancho/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "{\"kind\": \"pasar\", \"card\": $CARD}" | jq '{my_cards, my_choice, passes, race}'
```

### Casita robada

Casita robada adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/casita` | | `CasitaCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `target` (1, 2 or 3 hands to win, default 1), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` (`bot_tokens` is always empty: the server plays its bots) |
| `POST /api/casita/{id}/play` | `X-Seat-Token` | `{"kind": "levantar" \| "robar" \| "agregar" \| "tirar", "card": {"number": 7, "suit": "oro"}}`, with `target` (the seat robbed) for `robar`, and `since` | the view (`CasitaView`) |

The view has the `table`'s cards, your hand (`my_cards`), the cards left in the mazo (`stock`), each seat's `casita` (how many cards) and its `top` card, your legal `moves` (send one as it is), the hands won (`score`) and, with `assisted`, a `hint` on your turn (the move a `dificil` bot would make). `last_hand` has each casita's cards and the winner, null when the most is a tie. The rules are in [reglamento-casita-robada.md](reglamento-casita-robada.md).

```bash
GAME=$(curl -s -X POST $API/casita -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
MOVE=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c '.moves[0]')
curl -s -X POST $API/casita/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "$MOVE" | jq '{table, seats: [.seats[] | {name, casita, top}]}'
### Canasta

Canasta adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/canasta` | | `CanastaCreate`: `format` (`parejas`: 2 v 2, the default; `mano_a_mano`; `tres`: each alone), `target` (5000, 3000 or 1500), `seats` (one per player: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/canasta/{id}/play` | `X-Seat-Token` | `{"kind": ...}` with `since`: `robar`; `levantar` with `lays` (the pozo; the first of them is what joins its top card); `terminar` (no mazo left and the pozo not taken: the hand ends); `bajar` with `lays`; `tirar` with `card`; `cortar`; `preguntar`; `responder` with `yes` | the view (`CanastaView`), or 400 with the rule it breaks |

A card is `{"number": 1 to 13, "suit": "spade" \| "heart" \| "diamond" \| "club"}`, a joker `{"number": 1 or 2, "suit": "joker"}`, and a lay `{"number": 13, "cards": [...]}`: cards of your hand for your side's juego of that number, new or not. The view has the `phase` of the turn (`robar`, `jugar`, `responder`), the `mazo` and `pozo` counts, the `pozo_top` and whether it is `frozen`, each side's part of the table (`sides`: `melds`, `red_threes`, the `minimum` it opens with, `opened`, `canastas`), your cards (`my_cards`, and `drawn`, the ones you just took) and each seat's count. What you can do is worked out for you: `takes` (the ways to take the pozo; send one as `lays`), `way_out` (how `cortar` would put your hand down, null when you can't) and `can_ask`. `last_hand` has who cut (`cutter`, null when the mazo ran out), whether it was `hidden`, the `counts` by team and the cards everyone was `left` with. Events: `reparto`, `tres_rojo`, `robar`, `levantar`, `bajar`, `canasta`, `tirar`, `preguntar`, `responder`, `cortar`, `sin_mazo`, `fin_mano` and `resultado`. Assisted, the view's `hint` is the move a `dificil` bot would make. The rules are [docs/reglamento-canasta.md](reglamento-canasta.md).

```sh
GAME=$(curl -s -X POST $API/canasta -H 'content-type: application/json' \
  -d '{"format": "mano_a_mano", "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/canasta/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "robar"}' | jq '{phase, drawn, my_cards, sides}'
```

### Dominó

Dominó adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/domino` | | `DominoCreate`: `format` (`mano_a_mano`, `tres`, `cuatro`: each alone, drawing from the pozo; `parejas`: 2 v 2, seven tiles each and no pozo), `target` (100 or 50), `seats` (one per player: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/domino/{id}/play` | `X-Seat-Token` | `{"kind": "jugar", "tile": {"a": 3, "b": 5}, "side": "izquierda" \| "derecha"}` (the end of the line it goes at; ignored for the first tile) or `{"kind": "robar"}`, each with `since` | the view (`DominoView`) |

The view has the `line` from left to right, each tile turned as it lies (`a` at the left, so neighbours touch with the same number), `first` (where in it the salida is), your tiles (`my_tiles`), the tiles in the `pozo` and how many of them can still be drawn (`drawable`: two always stay with two players, one with more), your legal `moves` (send one as it is), `salida` (the tile that must open the mano), each seat's count (`tiles`) and the numbers it has shown it doesn't have by drawing or passing (`lacks`), `score` by team, and `last_hand`: who went `out` (null: a cierre), the `winner` team (null: a tie), the `points` and what everyone was `left` with. You draw only when nothing fits, and nobody sends a pass: the table passes for whoever can't move. Events: `reparto`, `jugar` (`tile`, `side`), `robar` (the tile is never told), `pasar`, `domino`, `cierre`, `fin_mano` and `resultado`. Assisted, the view's `hint` is the move a `dificil` bot would make. The rules are [docs/reglamento-domino.md](reglamento-domino.md).

```sh
GAME=$(curl -s -X POST $API/domino -H 'content-type: application/json' \
  -d '{"format": "mano_a_mano", "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
MOVE=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c '.moves[0]')
curl -s -X POST $API/domino/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "$MOVE" | jq '{line, my_tiles, moves}'
```

### Letrero (palabras)

The crossword board game. The tiles are dealt once and there are no waits: the bots after you play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/palabras` | | `PalabrasCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `lengua` (`es`, the default, or `en`: the tiles and the dictionary), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/palabras/{id}/play` | `X-Seat-Token` | `{"kind": "jugar", "tiles": [{"row": 6, "col": 6, "letter": "S"}, ...]}` (each new tile and its square, from 0; `"comodin": true` when a comodín stands for the letter), `{"kind": "cambiar", "letters": ["K", "?"]}` or `{"kind": "pasar"}`, each with `since` | the view (`PalabrasView`), or 400 when it isn't a play. `not in the dictionary: XYZ, ...` names the words that don't count: it is still your turn |

The view has the board in `rows` (13 strings: a letter, in lower case where a comodín stands for it, or `.`), your tiles in `my_rack` (`?` is a comodín), how many are left in the `bag`, each seat's `tiles` and `score`, the `last_play` (its tiles, `words` with their points, `points`, `full_rack`), and `quiet`, the turns in a row without a word, which end the partida at `quiet_limit`. Once `finished`, each seat's `left` tiles, the `adjustment` they made to its score, and the `winners` (several on a tie). Events: `reparto` (`seat` starts), `jugar` (`words`, `points`), `cambiar` (`number`), `pasar`, `fin` and `resultado`. Assisted, the view's `hint` on your turn is what a `dificil` bot would do: a `word`, its `points` and `tiles`, or the tiles to `change`. The rules are [docs/reglamento-palabras.md](reglamento-palabras.md).

```sh
GAME=$(curl -s -X POST $API/palabras -H 'content-type: application/json' \
  -d '{"lengua": "en", "assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
TILES=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c .hint.tiles)
curl -s -X POST $API/palabras/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "{\"kind\": \"jugar\", \"tiles\": $TILES}" | jq '{rows, last_play, my_rack}'
```

### Generala

Five dice and a score sheet. The server rolls ([ADR 0017](adr/0017-dice-results-from-the-server.md)); there are no waits, and the bots after you play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/generala` | | `GeneralaCreate`: `seats` (2 to 6: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `doble` (default true: a box for the doble generala), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/generala/{id}/play` | `X-Seat-Token` | `{"kind": "tirar", "keep": [0, 3]}` (roll all the dice but those, by index; `keep` is empty on the turn's first roll) or `{"kind": "anotar", "box": "full"}` (write the dice in a box, or cross it out if they are worth nothing there; the turn ends), each with `since` | the view (`GeneralaView`), or 400 when the move isn't legal |

The boxes are `uno` to `seis`, `escalera`, `full`, `poker`, `generala` and `doble`. The view has the five `dice` in order (empty before the turn's first roll), the indexes `kept` for the last roll, `rolls` and `rolls_left`, what the dice are `worth` in each open box of whoever's turn it is, and each seat's `sheet` (points by box, 0 for one crossed out) and `total`. Once `finished`, the `winners` (several on a tie) and `servida`, the seat that won with a generala on its first roll. Events: `reparto` (`seat` starts), `tirar` (`dice`, `kept`, and `seed`, which only says how the dice tumble), `anotar` (`box`, `points`), `servida` and `resultado`. Assisted, the view's `hint` on your turn is what a `dificil` bot would do: a `box` to write, or the indexes to `keep`. The rules are [docs/reglamento-generala.md](reglamento-generala.md).

```sh
GAME=$(curl -s -X POST $API/generala -H 'content-type: application/json' \
  -d '{"assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/generala/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "tirar"}' | jq '{dice, worth, hint}'
curl -s -X POST $API/generala/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "tirar", "keep": [0, 1]}' | jq '{dice, rolls_left, hint}'
```

### Batalla naval

Two seas of 10 by 10. Both players place their ships at the same time; whoever starts is drawn once both are ready, and the bots play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/naval` | | `NavalCreate`: `seats` (2: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `tiros` (`uno`: a shot each; `repite`, the default: a hit shoots again; `salva`: as many shots as ships you have afloat), `fleet` (`clasica`: five ships, or `cuaderno`: ten), `touching` (default false: ships may touch), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/naval/{id}/play` | `X-Seat-Token` | `{"kind": "colocar", "ships": [{"kind": "crucero", "cell": 16, "down": false}, ...]}` (the whole fleet, once) or `{"kind": "tirar", "cells": [16]}` (as many cells as the view's `volley`), each with `since` | the view (`NavalView`), or 400 when the move isn't legal |

A cell is a number, row by row: 0 is A1, 16 is B7, 99 is J10. A ship's `cell` is its first one, and it goes on to the right, or `down`. The view has `fleet_ships` (what each player places), `placing`, `turn`, `volley` and, for each seat, `ready`, the `hits` and `water` in their sea, the cells known to be water without a shot (`clear`), the ships `sunk`, and `ships`: all of them on your own seat, and `null` on the rival's until the game is over. Events: `reparto` (it begins), `colocar` (`seat` is ready), `empieza` (`seat` starts), `tirar` (`shots`: `cell`, `result` of `agua`, `tocado` or `hundido`, and the `ship` sunk) and `resultado`. Assisted, the view's `hint` on your turn is where a `dificil` bot would shoot. The rules are [docs/reglamento-batalla-naval.md](reglamento-batalla-naval.md).

```sh
GAME=$(curl -s -X POST $API/naval -H 'content-type: application/json' \
  -d '{"assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/naval/$GAME/play -H "X-Seat-Token: $TOKEN" -H 'content-type: application/json' \
  -d '{"kind": "colocar", "ships": [{"kind": "portaaviones", "cell": 0, "down": false},
    {"kind": "acorazado", "cell": 20, "down": false}, {"kind": "crucero", "cell": 40, "down": false},
    {"kind": "submarino", "cell": 60, "down": false}, {"kind": "destructor", "cell": 80, "down": false}]}' \
  | jq '{to_act, volley, hint}'
curl -s -X POST $API/naval/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "tirar", "cells": [44]}' | jq '.seats[1] | {hits, water, sunk}'
### Póker

No-limit Texas Hold'em, a tournament with play chips that exist only inside the game ([ADR 0019](adr/0019-poker-is-a-tournament-with-play-chips.md)). The server deals, and the bots after you play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/poker` | | `PokerCreate`: `seats` (2 to 6: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `stack` (the chips everyone starts with: 1000, the default, 2000 or 4000), `pace` (hands per level of blinds: 4, 8, the default, or 12), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/poker/{id}/play` | `X-Seat-Token` | `{"kind": "irse"}` (fold), `{"kind": "pasar"}` (check), `{"kind": "igualar"}` (call) or `{"kind": "apostar", "to": 120}` (bet or raise: `to` is what you have in front afterwards), each with `since` | the view (`PokerView`), or 400 when the move isn't legal |

On your turn `options` says what is legal: `call`, the chips to stay in (0: you can check, and there is nothing to fold to), and `min_to` and `max_to`, the smallest raise and all-in (null when you can't raise). The view has the blinds (`small`, `big`, `next_blinds`, `level_hands` left), the `button`, the `street` (`preflop`, `flop`, `turn`, `river`), the `board`, the `pot` with the bets in front, and `pots` by who can win them; your cards in `my_cards` and what they make in `my_hand`; and each seat's `chips`, `bet`, `folded`, `all_in`, `did`, its `cards` once shown to everyone, `won` when the hand is over and its `place` when it is out. English cards are `{"number": 1 to 13, "suit": "spade" \| "heart" \| "diamond" \| "club"}`, the ace 1. Events: `reparto`, `ciega`, `irse`, `pasar`, `igualar`, `apostar`, `subir`, `devolver` (what nobody matched goes back), `calle` (the next cards), `mostrar`, `pozo`, `afuera` and `resultado`. Assisted, the view's `hint` on your turn is what a `dificil` bot would do, with the `chance` of winning it sees, in %. The rules are [docs/reglamento-poker.md](reglamento-poker.md).

```sh
GAME=$(curl -s -X POST $API/poker -H 'content-type: application/json' \
  -d '{"assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq '{my_cards, pot, options, hint}'
curl -s -X POST $API/poker/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "igualar"}' | jq '{board, pot, options}'
```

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
| 403 | An unknown seat, host or bot token |
| 404 | Unknown game (finished and idle games are swept) |
| 409 | A seat that is taken or doesn't exist, a bot name in use, or a save that lost a race three times |
| 422 | A body that doesn't validate, a missing token header, or seats that don't fit the format |
| 429 | Rate limited (creating games, training records, logs; see `Retry-After`), or this address already has 3 games open (unfinished and played in the last 10 minutes) |
| 503 | Too many games running |

## Experiments that are not endpoints

The voice cantos and camera señas run entirely in the browser: in a game they send only the recognised move through `/act` or `/sena`, like a tap. They are pages: `/lab/voz` and `/lab/senas`. See [experiments.md](experiments.md).
