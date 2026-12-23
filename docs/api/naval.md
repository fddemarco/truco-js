# Batalla naval: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`naval`) and: `tiros` (`uno`, `repite`, `salva`), `fleet` (`clasica`, `cuaderno`), `touching`, `assisted`, `speed`.

Two seas of 10 by 10. Both players place their ships at the same time; whoever starts is drawn once both are ready, and the bots play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/naval` | | `NavalCreate`: `seats` (2: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `tiros` (`uno`: a shot each; `repite`, the default: a hit shoots again; `salva`: as many shots as ships you have afloat), `fleet` (`clasica`: five ships, or `cuaderno`: ten), `touching` (default false: ships may touch), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/naval/{id}/play` | `X-Seat-Token` | `{"kind": "colocar", "ships": [{"kind": "crucero", "cell": 16, "down": false}, ...]}` (the whole fleet, once) or `{"kind": "tirar", "cells": [16]}` (as many cells as the view's `volley`), each with `since` | the view (`NavalView`), or 400 when the move isn't legal |

A cell is a number, row by row: 0 is A1, 16 is B7, 99 is J10. A ship's `cell` is its first one, and it goes on to the right, or `down`. The view has `fleet_ships` (what each player places), `placing`, `turn`, `volley` and, for each seat, `ready`, the `hits` and `water` in their sea, the cells known to be water without a shot (`clear`), the ships `sunk`, and `ships`: all of them on your own seat, and `null` on the rival's until the game is over. Events: `reparto` (it begins), `colocar` (`seat` is ready), `empieza` (`seat` starts), `tirar` (`shots`: `cell`, `result` of `agua`, `tocado` or `hundido`, and the `ship` sunk) and `resultado`. Assisted, the view's `hint` on your turn is where a `dificil` bot would shoot. The rules are [docs/reglamento-batalla-naval.md](../reglamento-batalla-naval.md).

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
