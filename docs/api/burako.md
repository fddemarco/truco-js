# Burako: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`burako`) and: `format`, `target`, `assisted`, `speed`.

Burako adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/burako` | | `BurakoCreate`: `format` (`parejas`: 2 v 2, the default; `mano_a_mano`), `target` (3000, 2000 or 1500), `seats` (one per player: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/burako/{id}/play` | `X-Seat-Token` | `{"kind": ...}` with `since`: `robar`; `levantar` (the whole pozo); `cambiar` (the hand's first tile goes to the pozo for another); `bajar` with `lays`; `tirar` with `tile` | the view (`BurakoView`), or 400 with the rule it breaks |

A tile is `{"number": 1 to 13, "suit": "negro" \| "azul" \| "rojo" \| "amarillo"}`, a comodín `{"number": 0, "suit": "comodin"}`, and a lay `{"tiles": [...], "meld": null}`: tiles of your hand that make a new juego, or that join your side's juego at the place `meld`. The server puts them in order and places the comodín.

The view has the `phase` of the turn (`robar`, `jugar`, `terminada`), how many tiles the `mazo` has, the `pozo` (every tile, the last one thrown at the end), each side's part of the table (`sides`: `melds`, `canastas`, and whether it took its `muerto`), your tiles (`my_tiles`, and `drawn`, the ones you just took) and each seat's count. A meld has its `kind` (`escalera` or `pierna`), its `tiles` in order, the place of its comodín (`wild`), its `number` (an escalera's first), and whether it is a `canasta` and `pure`. `can_swap` says whether `cambiar` is allowed now, and `barred` is the tile you can't throw on this turn. `last_hand` has the `closer` (null when the mazo ran out), whether the hand was `void`, the `counts` by team and the tiles everyone was `left` with. Events: `reparto`, `robar`, `levantar`, `cambiar`, `bajar`, `canasta`, `tirar`, `muerto`, `cerrar`, `sin_mazo`, `fin_mano` and `resultado`. Assisted, the view's `hint` is the move a `dificil` bot would make. The rules are [docs/reglamento-burako.md](../reglamento-burako.md).

```sh
GAME=$(curl -s -X POST $API/burako -H 'content-type: application/json' \
  -d '{"format": "mano_a_mano", "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/burako/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "robar"}' | jq '{phase, drawn, my_tiles, sides}'
```
