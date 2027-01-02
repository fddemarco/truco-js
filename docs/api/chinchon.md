# Chinchón: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`chinchon`) and: `players` (2 to 4), `deck`, `limit`, `minus_ten`, `rejoin`, `assisted`, `speed`.

Chinchón adds two routes too:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/chinchon` | | `ChinchonCreate`: `seats` (2 to 4: `{"kind": "human", "name"}`, `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}` or `{"kind": "client_bot", "client_bot": "heur"}`), `deck` (50 with two jokers, 48 or 40), `limit` (100 or 101), `minus_ten` (default true), `rejoin` (default false), `speed`, `assisted` (default false: hints, as [escoba's](escoba.md)) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/chinchon/{id}/play` | `X-Seat-Token` | `{"kind": "draw", "source": "stock" \| "pile"}`, `{"kind": "discard", "card": {"number": 12, "suit": "sword"}}` or `{"kind": "cut", "card": ...}`, each with `since` | the view (`ChinchonView`) |

A joker is `{"number": 1 or 2, "suit": "joker"}`. The view has the `pile`'s top card, `pile_size` and the whole pile (`pile_cards`, its top last: every card in it was thrown face up), the cards each seat took from the pile and still holds (`known`), the cards left in the stock (`stock`), your hand (`my_cards`) and how it splits into melds (`arrangement`: `melds`, `loose`, `points`), the card you just drew (`drawn`), your legal `moves` (a cut's with the `points` it leaves and whether it is a `chinchon`), each seat's `score`, `out` and `rejoined`, and `last_hand`: how everyone laid down (melds, cards added to others' melds, loose cards, points). Events: `deal`, `draw` (`source`; `card` only from the pile), `discard`, `rearrange`, `cut`, `chinchon`, `hand_end`, `eliminated`, `rejoin` and `result`. The rules are [docs/rulebook-chinchon.md](../rulebook-chinchon.md).

```sh
GAME=$(curl -s -X POST $API/chinchon -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "hard"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/chinchon/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "draw", "source": "stock"}' | jq '{my_cards, arrangement, moves}'
```

`player_stats` has what each seat did in the whole match: `cuts`, `minus_ten`, `chinchones` and the `points` its loose cards cost it. Conga's view has it too.
