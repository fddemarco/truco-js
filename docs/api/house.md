# Steal the house: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`house`) and: `players` (2 to 4), `target`, `assisted`, `speed`.

Steal the house adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/house` | | `HouseCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}`), `target` (1, 2 or 3 hands to win, default 1), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` (`bot_tokens` is always empty: the server plays its bots) |
| `POST /api/house/{id}/play` | `X-Seat-Token` | `{"kind": "take" \| "steal" \| "add" \| "discard", "card": {"number": 7, "suit": "coin"}}`, with `target` (the seat robbed) for `steal`, and `since` | the view (`HouseView`) |

The view has the `table`'s cards, your hand (`my_cards`), the cards left in the stock (`stock`), each seat's `house` (how many cards) and its `top` card, your legal `moves` (send one as it is), the hands won (`score`) and, with `assisted`, a `hint` on your turn (the move a `hard` bot would make). `last_hand` has each house's cards and the winner, null when the most is a tie. The rules are in [rulebook-steal-the-house.md](../rulebook-steal-the-house.md).

```bash
GAME=$(curl -s -X POST $API/house -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
MOVE=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c '.moves[0]')
curl -s -X POST $API/house/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "$MOVE" | jq '{table, seats: [.seats[] | {name, house, top}]}'
