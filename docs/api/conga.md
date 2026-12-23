# Conga: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`conga`) and: `players` (2 to 4), `deck`, `limit`, `reenganche`, `assisted`, `speed`.

Conga is chinchón's sibling and is played at the same table: the move is a `ChinchonPlay` and the view a `ChinchonView` with `game` `conga` (`chinchon` in a move, in `last_hand` and as an event is then a conga: seven cards in one escalera with no comodín). Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/conga` | | `CongaCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `deck` (40, the default, or 48, with the as de oros as comodín; or 50, with two), `limit` (70, 100 or 150), `reenganche` (default true), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/conga/{id}/play` | `X-Seat-Token` | as chinchón's | the view (`ChinchonView`) |

The as de oros is always `{"number": 1, "suit": "oro"}`, and is the comodín unless `deck` is 50. The mano opens the hand: eight cards, `phase` `tirar`, no `pozo` and no `drawn`. `cut_blocked` says why a hand with 5 or fewer loose may not cut on your turn: `vuelta` (the first round), `comodines` (you hold both) or `limite` (you would end over the limit). The rules are [docs/reglamento-conga.md](../reglamento-conga.md).

```sh
GAME=$(curl -s -X POST $API/conga -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "dificil"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq '{phase, my_cards, arrangement, moves, cut_blocked}'
```
