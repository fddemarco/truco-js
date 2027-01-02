# Canasta: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`canasta`) and: `format`, `target`, `assisted`, `speed`.

Canasta adds two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/canasta` | | `CanastaCreate`: `format` (`pairs`: 2 v 2, the default; `heads_up`; `three`: each alone), `target` (5000, 3000 or 1500), `seats` (one per player: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}`), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/canasta/{id}/play` | `X-Seat-Token` | `{"kind": ...}` with `since`: `draw`; `take` with `lays` (the pile; the first of them is what joins its top card); `finish` (no stock left and the pile not taken: the hand ends); `lay` with `lays`; `discard` with `card`; `cut`; `ask`; `answer` with `yes` | the view (`CanastaView`), or 400 with the rule it breaks |

A card is `{"number": 1 to 13, "suit": "spade" \| "heart" \| "diamond" \| "club"}`, a joker `{"number": 1 or 2, "suit": "joker"}`, and a lay `{"number": 13, "cards": [...]}`: cards of your hand for your side's meld of that number, new or not. The view has the `phase` of the turn (`draw`, `play`, `answer`), the `stock` and `pile` counts, the `pile_top` and whether it is `frozen`, each side's part of the table (`sides`: `melds`, `red_threes`, the `minimum` it opens with, `opened`, `canastas`), your cards (`my_cards`, and `drawn`, the ones you just took) and each seat's count. What you can do is worked out for you: `takes` (the ways to take the pile; send one as `lays`), `way_out` (how `cut` would put your hand down, null when you can't) and `can_ask`. `last_hand` has who cut (`cutter`, null when the stock ran out), whether it was `hidden`, the `counts` by team and the cards everyone was `left` with. Events: `deal`, `red_three`, `draw`, `take`, `lay`, `canasta`, `discard`, `ask`, `answer`, `cut`, `no_deck`, `hand_end` and `result`. Assisted, the view's `hint` is the move a `hard` bot would make. The rules are [docs/rulebook-canasta.md](../rulebook-canasta.md).

```sh
GAME=$(curl -s -X POST $API/canasta -H 'content-type: application/json' \
  -d '{"format": "heads_up", "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/canasta/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "draw"}' | jq '{phase, drawn, my_cards, sides}'
```
