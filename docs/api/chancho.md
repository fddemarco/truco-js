# Chancho va: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`chancho`) and: `players` (3 to 6), `eliminacion`, `assisted`, `speed`.

Chancho va is a race: everyone chooses at once and the first hand down starts five seconds for the rest. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/chancho` | | `ChanchoCreate`: `seats` (3 to 6: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `eliminacion` (default false: whoever completes CHANCHO is out and the rest play on), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/chancho/{id}/play` | `X-Seat-Token` | `{"kind": "pasar", "card": {"number": 3, "suit": "oro"}}` (the card you pass to the left; send another to change it until everyone has chosen, V4.3) or `{"kind": "chancho", "reaction_ms": 420}` (put your hand down), each with `since` | the view (`ChanchoView`) |

The view has your four cards (`my_cards`), the card you chose (`my_choice`), whether cards are still being passed (`passing`) and how many passes went round (`passes`), the numbers in play (`numbers`: one per player), each seat's `letters`, `out`, `chose` and `planted` (a hand on the table), and `race` while one runs: the first hand down (`first`), its time (`at`) and the `deadline`; `deal_at` is that deadline, so ask for the view then. `reaction_ms` is how long you took since your screen first showed another hand down: the server puts your hand at the first one's time plus that (at least 150 ms, never later than when it arrives), so polling and the network don't count against you; with no race on, it is ignored. Between rounds `last_round` says who gathered four (`first`, `number`) or went down en falso (`falsa`), every hand in `order` with its `ms` after the first, and who got a letter (`letters`); at the end `chanchos` (whoever completed the word) and, with eliminación, the `winner`. A bot's choice is hidden: a bot holding four shows as having chosen. Events: `reparto`, `pase`, `chancho` (`number`), `mano` (`number`: ms after the first), `falsa`, `letra` (`number`: the letters it now has), `eliminado` and `resultado`. Assisted, the view's `hint` is the card a `dificil` bot would pass, or `chancho: true` when your hand should go down. The rules are [docs/reglamento-chancho-va.md](../reglamento-chancho-va.md).

```sh
GAME=$(curl -s -X POST $API/chancho -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}, {"kind": "bot", "level": "dificil"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
CARD=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c '.my_cards[0] | {number, suit}')
curl -s -X POST $API/chancho/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "{\"kind\": \"pasar\", \"card\": $CARD}" | jq '{my_cards, my_choice, passes, race}'
```
