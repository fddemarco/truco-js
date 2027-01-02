# Burako: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`burako`) and: `format`, `target`, `assisted`, `speed`.

Burako adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/burako` | | `BurakoCreate`: `format` (`pairs`: 2 v 2, the default; `heads_up`), `target` (3000, 2000 or 1500), `seats` (one per player: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}`), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/burako/{id}/play` | `X-Seat-Token` | `{"kind": ...}` with `since`: `draw`; `take` (the whole pile); `swap` (the hand's first tile goes to the pile for another); `lay` with `lays`; `discard` with `tile` | the view (`BurakoView`), or 400 with the rule it breaks |

A tile is `{"number": 1 to 13, "suit": "black" \| "blue" \| "red" \| "yellow"}`, a joker `{"number": 0, "suit": "joker"}`, and a lay `{"tiles": [...], "meld": null}`: tiles of your hand that make a new meld, or that join your side's meld at the place `meld`. The server puts them in order and places the joker.

The view has the `phase` of the turn (`draw`, `play`, `over`), how many tiles the `stock` has, the `pile` (every tile, the last one thrown at the end), each side's part of the table (`sides`: `melds`, `canastas`, and whether it took its `pot`), your tiles (`my_tiles`, and `drawn`, the ones you just took) and each seat's count. A meld has its `kind` (`run` or `group`), its `tiles` in order, the place of its joker (`wild`), its `number` (a run's first), and whether it is a `canasta` and `pure`. `can_swap` says whether `swap` is allowed now, and `barred` is the tile you can't throw on this turn. `last_hand` has the `closer` (null when the stock ran out), whether the hand was `void`, the `counts` by team and the tiles everyone was `left` with. Events: `deal`, `draw`, `take`, `swap`, `lay`, `canasta`, `discard`, `pot`, `close`, `no_deck`, `hand_end` and `result`. Assisted, the view's `hint` is the move a `hard` bot would make. The rules are [docs/rulebook-burako.md](../rulebook-burako.md).

```sh
GAME=$(curl -s -X POST $API/burako -H 'content-type: application/json' \
  -d '{"format": "heads_up", "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/burako/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "draw"}' | jq '{phase, drawn, my_tiles, sides}'
```
