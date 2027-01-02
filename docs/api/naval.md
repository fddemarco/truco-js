# Naval battle: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`naval`) and: `firing` (`one`, `hit_again`, `salvo`), `fleet` (`classic`, `notebook`), `touching`, `assisted`, `speed`.

Two seas of 10 by 10. Both players place their ships at the same time; whoever starts is drawn once both are ready, and the bots play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/naval` | | `NavalCreate`: `seats` (2: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}`), `firing` (`one`: a shot each; `hit_again`, the default: a hit shoots again; `salvo`: as many shots as ships you have afloat), `fleet` (`classic`: five ships, or `notebook`: ten), `touching` (default false: ships may touch), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/naval/{id}/play` | `X-Seat-Token` | `{"kind": "place", "ships": [{"kind": "cruiser", "cell": 16, "down": false}, ...]}` (the whole fleet, once) or `{"kind": "fire", "cells": [16]}` (as many cells as the view's `volley`), each with `since` | the view (`NavalView`), or 400 when the move isn't legal |

A cell is a number, row by row: 0 is A1, 16 is B7, 99 is J10. A ship's `cell` is its first one, and it goes on to the right, or `down`. The view has `fleet_ships` (what each player places), `placing`, `turn`, `volley` and, for each seat, `ready`, the `hits` and `water` in their sea, the cells known to be water without a shot (`clear`), the ships `sunk`, and `ships`: all of them on your own seat, and `null` on the rival's until the game is over. Events: `deal` (it begins), `place` (`seat` is ready), `starts` (`seat` starts), `fire` (`shots`: `cell`, `result` of `miss`, `hit` or `sunk`, and the `ship` sunk) and `result`. Assisted, the view's `hint` on your turn is where a `hard` bot would shoot. The rules are [docs/rulebook-naval-battle.md](../rulebook-naval-battle.md).

```sh
GAME=$(curl -s -X POST $API/naval -H 'content-type: application/json' \
  -d '{"assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/naval/$GAME/play -H "X-Seat-Token: $TOKEN" -H 'content-type: application/json' \
  -d '{"kind": "place", "ships": [{"kind": "carrier", "cell": 0, "down": false},
    {"kind": "battleship", "cell": 20, "down": false}, {"kind": "cruiser", "cell": 40, "down": false},
    {"kind": "submarine", "cell": 60, "down": false}, {"kind": "destroyer", "cell": 80, "down": false}]}' \
  | jq '{to_act, volley, hint}'
curl -s -X POST $API/naval/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "fire", "cells": [44]}' | jq '.seats[1] | {hits, water, sunk}'
