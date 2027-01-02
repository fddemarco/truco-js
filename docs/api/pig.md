# Pig: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`pig`) and: `players` (3 to 6), `elimination`, `assisted`, `speed`.

Pig is a race: everyone chooses at once and the first hand down starts five seconds for the rest. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/pig` | | `PigCreate`: `seats` (3 to 6: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}`), `elimination` (default false: whoever completes PIG is out and the rest play on), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/pig/{id}/play` | `X-Seat-Token` | `{"kind": "pass", "card": {"number": 3, "suit": "coin"}}` (the card you pass to the left; send another to change it until everyone has chosen, V4.3) or `{"kind": "pig", "reaction_ms": 420}` (put your hand down), each with `since` | the view (`PigView`) |

The view has your four cards (`my_cards`), the card you chose (`my_choice`), whether cards are still being passed (`passing`) and how many passes went round (`passes`), the numbers in play (`numbers`: one per player), each seat's `letters`, `out`, `chose` and `planted` (a hand on the table), and `race` while one runs: the first hand down (`first`), its time (`at`) and the `deadline`; `deal_at` is that deadline, so ask for the view then. `reaction_ms` is how long you took since your screen first showed another hand down: the server puts your hand at the first one's time plus that (at least 150 ms, never later than when it arrives), so polling and the network don't count against you; with no race on, it is ignored. Between rounds `last_round` says who gathered four (`first`, `number`) or went down falsely (`false_call`), every hand in `order` with its `ms` after the first, and who got a letter (`letters`); at the end `pigs` (whoever completed the word) and, with elimination, the `winner`. A bot's choice is hidden: a bot holding four shows as having chosen. Events: `deal`, `pass`, `pig` (`number`), `hand` (`number`: ms after the first), `false_call`, `letter` (`number`: the letters it now has), `eliminated` and `result`. Assisted, the view's `hint` is the card a `hard` bot would pass, or `pig: true` when your hand should go down. The rules are [docs/rulebook-pig.md](../rulebook-pig.md).

```sh
GAME=$(curl -s -X POST $API/pig -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}, {"kind": "bot", "level": "hard"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
CARD=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c '.my_cards[0] | {number, suit}')
curl -s -X POST $API/pig/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "{\"kind\": \"pass\", \"card\": $CARD}" | jq '{my_cards, my_choice, passes, race}'
```
