# Dominó: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`domino`) and: `format`, `target`, `assisted`, `speed`.

Dominó adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/domino` | | `DominoCreate`: `format` (`mano_a_mano`, `tres`, `cuatro`: each alone, drawing from the pozo; `parejas`: 2 v 2, seven tiles each and no pozo), `target` (100 or 50), `seats` (one per player: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/domino/{id}/play` | `X-Seat-Token` | `{"kind": "jugar", "tile": {"a": 3, "b": 5}, "side": "izquierda" \| "derecha"}` (the end of the line it goes at; ignored for the first tile) or `{"kind": "robar"}`, each with `since` | the view (`DominoView`) |

The view has the `line` from left to right, each tile turned as it lies (`a` at the left, so neighbours touch with the same number), `first` (where in it the salida is), your tiles (`my_tiles`), the tiles in the `pozo` and how many of them can still be drawn (`drawable`: two always stay with two players, one with more), your legal `moves` (send one as it is), `salida` (the tile that must open the mano), each seat's count (`tiles`) and the numbers it has shown it doesn't have by drawing or passing (`lacks`), `score` by team, and `last_hand`: who went `out` (null: a cierre), the `winner` team (null: a tie), the `points` and what everyone was `left` with. You draw only when nothing fits, and nobody sends a pass: the table passes for whoever can't move. Events: `reparto`, `jugar` (`tile`, `side`), `robar` (the tile is never told), `pasar`, `domino`, `cierre`, `fin_mano` and `resultado`. Assisted, the view's `hint` is the move a `dificil` bot would make. The rules are [docs/reglamento-domino.md](../reglamento-domino.md).

```sh
GAME=$(curl -s -X POST $API/domino -H 'content-type: application/json' \
  -d '{"format": "mano_a_mano", "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
MOVE=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c '.moves[0]')
curl -s -X POST $API/domino/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "$MOVE" | jq '{line, my_tiles, moves}'
```
