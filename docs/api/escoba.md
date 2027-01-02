# Escoba de 15: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`escoba`) and: `format`, `target`, `assisted`, `speed`.

Escoba adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/escoba` | | `EscobaCreate`: `format` (`pairs` 2 v 2, `heads_up`, `three`, `four`), `target` (15, 21 or 30), `seats` (one per player: `{"kind": "human", "name"}`, `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}` or `{"kind": "client_bot", "client_bot": "pimc"}`, below), `speed`, `assisted` (default false: hints, below) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/escoba/{id}/play` | `X-Seat-Token` | `{"card": {"number": 7, "suit": "coin"}, "take": [{"number": 5, "suit": "cup"}, {"number": 3, "suit": "club"}], "since": 14}` (an empty `take` drops the card) | the view (`EscobaView`) |

The view has the table cards, your hand (`my_cards`), your legal `moves` (each a card and what it lifts; send one as it is), `piles`, `escobas` and the cards `lifted` per team this hand (lifting is done face up), `last_taker`, `stock`, `dealer`, and `last_count`, the last hand's count (cards, coins, seven of coins, seventy, escobas). Events: `deal`, `opening_cards`, `play` (`cards`: what it lifted), `escoba`, `rest`, `hand_end` and `result`. The rules are [docs/rulebook-escoba-15.md](../rulebook-escoba-15.md).

A `client_bot` seat (escoba or chinchón) is a bot of the frontend's roster that the host's browser plays: the create answer's `bot_tokens` holds its seat's token, and the browser plays it like a person, through the view and the play route with that token (a bot seat's view carries no `steps`). The server never moves it.

An `assisted` match (escoba or chinchón) says so in the view (`assisted`), and on a human seat's turn its view carries `hint`: one of its `moves`, the one a `hard` bot would make (escoba: the card and what it lifts; chinchón: where to draw from, then the card to throw or cut with). The hint has its own dice, so asking for it twice gives the same move and the match's deals don't change.

```sh
GAME=$(curl -s -X POST $API/escoba -H 'content-type: application/json' \
  -d '{"format": "heads_up", "target": 15, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq '{table, my_cards, moves}'
```

`player_stats` has what each seat did in the whole match (`cards`, `escobas`, `best_escobas` in one hand, `sevens` de coin), and `full_hands`, once it ends, how many hands each team won every point of.
