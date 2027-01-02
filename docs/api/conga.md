# Conga: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`conga`) and: `players` (2 to 4), `deck`, `limit`, `rejoin`, `assisted`, `speed`.

Conga is chinchón's sibling and is played at the same table: the move is a `ChinchonPlay` and the view a `ChinchonView` with `game` `conga` (`chinchon` in a move, in `last_hand` and as an event is then a conga: seven cards in one run with no joker). Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/conga` | | `CongaCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}`), `deck` (40, the default, or 48, with the ace of coins as joker; or 50, with two), `limit` (70, 100 or 150), `rejoin` (default true), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/conga/{id}/play` | `X-Seat-Token` | as chinchón's | the view (`ChinchonView`) |

The ace of coins is always `{"number": 1, "suit": "coin"}`, and is the joker unless `deck` is 50. The hand opens the hand: eight cards, `phase` `discard`, no `pile` and no `drawn`. `cut_blocked` says why a hand with 5 or fewer loose may not cut on your turn: `first_round` (the first round), `jokers` (you hold both) or `limit` (you would end over the limit). The rules are [docs/rulebook-conga.md](../rulebook-conga.md).

```sh
GAME=$(curl -s -X POST $API/conga -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "hard"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq '{phase, my_cards, arrangement, moves, cut_blocked}'
```
