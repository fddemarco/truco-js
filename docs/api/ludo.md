# Ludo: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`ludo`) and: `players` (2 to 4), `pieces`, `blockades`, `bonus`, `assisted`, `speed`.

A board, one die and four tokens each. The server rolls ([ADR 0017](../adr/0017-dice-results-from-the-server.md)); nothing is hidden and there are no waits, and the bots after you play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/ludo` | | `LudoCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}`), `pieces` (4 or 2 each), `blockades` (default true: two tokens together stop the rivals), `bonus` (default true: another roll for eating or getting home), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/ludo/{id}/play` | `X-Seat-Token` | `{"kind": "roll"}` (roll the die) or `{"kind": "move", "token": 1}` (move that token what the die says, 0 to 3), each with `since` | the view (`LudoView`), or 400 when the move isn't legal |

When only one token can move, or they would all make the same move, the table makes it in the same request; when none can, it passes the turn. So `move` is needed only when there is something to choose.

Each seat of the view has its `arm` of the board (0 to 3, clockwise: also its colour, red, blue, yellow and green), its `tokens` and how many are `home`. A token is the step it is on, counted from its own home: 0 in it, 1 on its start, up to 51 round the track, 52 to 56 on its home stretch and 57 on the goal. While `die` is set, `to_act` has to choose one of `moves` (`token`, the step where it would `end` and how many it `eats`); otherwise they have to roll. `sixes` counts the ones in a row this turn. Once `finished`, the `winner` and the `ranking`.

Events: `deal` (`seat` starts), `roll` (`die`, and `seed`, which only says how it tumbles), `three_sixes` (the third 6 in a row loses the turn), `pass` (can't move), `move` (`token`, `start`, `end`), `capture` (`seat` sent `target`'s `token` home from its step `start`), `arrive` (a token is on the goal) and `result`. Assisted, the view's `hint` on your turn is the token a `hard` bot would move. The rules are [docs/rulebook-ludo.md](../rulebook-ludo.md).

```sh
GAME=$(curl -s -X POST $API/ludo -H 'content-type: application/json' \
  -d '{"assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/ludo/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "roll"}' | jq '{to_act, die, moves, hint}'
# once `moves` has something to choose:
curl -s -X POST $API/ludo/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "move", "token": 0}' | jq '.seats[0].tokens'
```
