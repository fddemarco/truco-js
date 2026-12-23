# Casita robada: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`casita`) and: `players` (2 to 4), `target`, `assisted`, `speed`.

Casita robada adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/casita` | | `CasitaCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `target` (1, 2 or 3 hands to win, default 1), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` (`bot_tokens` is always empty: the server plays its bots) |
| `POST /api/casita/{id}/play` | `X-Seat-Token` | `{"kind": "levantar" \| "robar" \| "agregar" \| "tirar", "card": {"number": 7, "suit": "oro"}}`, with `target` (the seat robbed) for `robar`, and `since` | the view (`CasitaView`) |

The view has the `table`'s cards, your hand (`my_cards`), the cards left in the mazo (`stock`), each seat's `casita` (how many cards) and its `top` card, your legal `moves` (send one as it is), the hands won (`score`) and, with `assisted`, a `hint` on your turn (the move a `dificil` bot would make). `last_hand` has each casita's cards and the winner, null when the most is a tie. The rules are in [reglamento-casita-robada.md](../reglamento-casita-robada.md).

```bash
GAME=$(curl -s -X POST $API/casita -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
MOVE=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c '.moves[0]')
curl -s -X POST $API/casita/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "$MOVE" | jq '{table, seats: [.seats[] | {name, casita, top}]}'
