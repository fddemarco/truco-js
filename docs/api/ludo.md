# Ludo: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`ludo`) and: `players` (2 to 4), `fichas`, `barreras`, `premio`, `assisted`, `speed`.

A board, one die and four tokens each. The server rolls ([ADR 0017](../adr/0017-dice-results-from-the-server.md)); nothing is hidden and there are no waits, and the bots after you play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/ludo` | | `LudoCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `fichas` (4 or 2 each), `barreras` (default true: two tokens together stop the rivals), `premio` (default true: another roll for eating or getting home), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/ludo/{id}/play` | `X-Seat-Token` | `{"kind": "tirar"}` (roll the die) or `{"kind": "mover", "token": 1}` (move that token what the die says, 0 to 3), each with `since` | the view (`LudoView`), or 400 when the move isn't legal |

When only one token can move, or they would all make the same move, the table makes it in the same request; when none can, it passes the turn. So `mover` is needed only when there is something to choose.

Each seat of the view has its `arm` of the board (0 to 3, clockwise: also its colour, red, blue, yellow and green), its `tokens` and how many are `home`. A token is the step it is on, counted from its own casa: 0 in it, 1 on its salida, up to 51 round the track, 52 to 56 on its recta final and 57 on the meta. While `die` is set, `to_act` has to choose one of `moves` (`token`, the step where it would `end` and how many it `eats`); otherwise they have to roll. `sixes` counts the ones in a row this turn. Once `finished`, the `winner` and the `ranking`.

Events: `reparto` (`seat` starts), `tirar` (`die`, and `seed`, which only says how it tumbles), `tres_seises` (the third 6 in a row loses the turn), `pasar` (can't move), `mover` (`token`, `start`, `end`), `comer` (`seat` sent `target`'s `token` home from its step `start`), `llegar` (a token is on the meta) and `resultado`. Assisted, the view's `hint` on your turn is the token a `dificil` bot would move. The rules are [docs/reglamento-ludo.md](../reglamento-ludo.md).

```sh
GAME=$(curl -s -X POST $API/ludo -H 'content-type: application/json' \
  -d '{"assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/ludo/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "tirar"}' | jq '{to_act, die, moves, hint}'
# once `moves` has something to choose:
curl -s -X POST $API/ludo/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "mover", "token": 0}' | jq '.seats[0].tokens'
```
