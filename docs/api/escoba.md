# Escoba de 15: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`escoba`) and: `format`, `target`, `assisted`, `speed`, `party`.

Escoba adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/escoba` | | `EscobaCreate`: `format` (`parejas` 2 v 2, `mano_a_mano`, `tres`, `cuatro`), `target` (15, 21 or 30), `seats` (one per player: `{"kind": "human", "name"}`, `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}` or `{"kind": "client_bot", "client_bot": "pimc"}`, below), `speed`, `assisted` (default false: hints, below), `party` (Modo Fiesta, below) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/escoba/{id}/play` | `X-Seat-Token` | `{"card": {"number": 7, "suit": "oro"}, "take": [{"number": 5, "suit": "copa"}, {"number": 3, "suit": "basto"}], "since": 14}` (an empty `take` drops the card) | the view (`EscobaView`) |

The view has the table cards, your hand (`my_cards`), your legal `moves` (each a card and what it lifts; send one as it is), `piles`, `escobas` and the cards `lifted` per team this hand (lifting is done face up), `last_taker`, `stock`, `dealer`, and `last_count`, the last hand's count (cards, oros, siete de oro, setenta, escobas). Events: `reparto`, `muestra`, `jugar` (`cards`: what it lifted), `escoba`, `resto`, `fin_mano` and `resultado`. The rules are [docs/reglamento-escoba-15.md](../reglamento-escoba-15.md).

A `client_bot` seat (escoba or chinchón) is a bot of the frontend's roster that the host's browser plays: the create answer's `bot_tokens` holds its seat's token, and the browser plays it like a person, through the view and the play route with that token (a bot seat's view carries no `steps`). The server never moves it.

Modo Fiesta (escoba or chinchón, [party-mode.md §11](../party-mode.md#11-escoba-and-chinchón)): `"party": {"intensity": "suave" | "normal" | "caos"}` on create (server bots only: a `client_bot` seat is refused, 422). The view then has `party`: `slots` (the hidden deck's size), `revealed` (each `id`, `side`: the team or seat that got it, null for the table, and `at`), `progress` and `next_at` (escoba: combined points; chinchón: hands played), the `stage` in play with `stage_hands` left, and the `permanents`. Each reveal is a `modificador` event (`power`; escoba's `team`, chinchón's `seat`, the side) at the head of the deal's events, with the score after it in `points`. Escoba's `open_hands` holds every seat's cards while A la vista is in play; chinchón's Segunda vida brings a player back with a `reenganche` event whose `power` is `segunda_vida`.

An `assisted` partida (escoba or chinchón) says so in the view (`assisted`), and on a human seat's turn its view carries `hint`: one of its `moves`, the one a `dificil` bot would make (escoba: the card and what it lifts; chinchón: where to draw from, then the card to throw or cut with). The hint has its own dice, so asking for it twice gives the same move and the partida's deals don't change.

```sh
GAME=$(curl -s -X POST $API/escoba -H 'content-type: application/json' \
  -d '{"format": "mano_a_mano", "target": 15, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq '{table, my_cards, moves}'
```

`player_stats` has what each seat did in the whole partida (`cards`, `escobas`, `best_escobas` in one hand, `sietes` de oro), and `full_hands`, once it ends, how many hands each team won every point of.
