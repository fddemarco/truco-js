# Generala: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`generala`) and: `players` (2 to 6), `doble`, `assisted`, `speed`.

Five dice and a score sheet. The server rolls ([ADR 0017](../adr/0017-dice-results-from-the-server.md)); there are no waits, and the bots after you play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/generala` | | `GeneralaCreate`: `seats` (2 to 6: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `doble` (default true: a box for the doble generala), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/generala/{id}/play` | `X-Seat-Token` | `{"kind": "tirar", "keep": [0, 3]}` (roll all the dice but those, by index; `keep` is empty on the turn's first roll) or `{"kind": "anotar", "box": "full"}` (write the dice in a box, or cross it out if they are worth nothing there; the turn ends), each with `since` | the view (`GeneralaView`), or 400 when the move isn't legal |

The boxes are `uno` to `seis`, `escalera`, `full`, `poker`, `generala` and `doble`. The view has the five `dice` in order (empty before the turn's first roll), the indexes `kept` for the last roll, `rolls` and `rolls_left`, what the dice are `worth` in each open box of whoever's turn it is, and each seat's `sheet` (points by box, 0 for one crossed out) and `total`. Once `finished`, the `winners` (several on a tie) and `servida`, the seat that won with a generala on its first roll. Events: `reparto` (`seat` starts), `tirar` (`dice`, `kept`, and `seed`, which only says how the dice tumble), `anotar` (`box`, `points`), `servida` and `resultado`. Assisted, the view's `hint` on your turn is what a `dificil` bot would do: a `box` to write, or the indexes to `keep`. The rules are [docs/reglamento-generala.md](../reglamento-generala.md).

```sh
GAME=$(curl -s -X POST $API/generala -H 'content-type: application/json' \
  -d '{"assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/generala/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "tirar"}' | jq '{dice, worth, hint}'
curl -s -X POST $API/generala/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "tirar", "keep": [0, 1]}' | jq '{dice, rolls_left, hint}'
```
