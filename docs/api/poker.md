# Póker: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`poker`) and: `players` (2 to 6), `stack`, `pace`, `assisted`, `speed`.

No-limit Texas Hold'em, a tournament with play chips that exist only inside the game ([ADR 0019](../adr/0019-poker-is-a-tournament-with-play-chips.md)). The server deals, and the bots after you play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/poker` | | `PokerCreate`: `seats` (2 to 6: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `stack` (the chips everyone starts with: 1000, the default, 2000 or 4000), `pace` (hands per level of blinds: 4, 8, the default, or 12), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/poker/{id}/play` | `X-Seat-Token` | `{"kind": "irse"}` (fold), `{"kind": "pasar"}` (check), `{"kind": "igualar"}` (call) or `{"kind": "apostar", "to": 120}` (bet or raise: `to` is what you have in front afterwards), each with `since` | the view (`PokerView`), or 400 when the move isn't legal |

On your turn `options` says what is legal: `call`, the chips to stay in (0: you can check, and there is nothing to fold to), and `min_to` and `max_to`, the smallest raise and all-in (null when you can't raise). The view has the blinds (`small`, `big`, `next_blinds`, `level_hands` left), the `button`, the `street` (`preflop`, `flop`, `turn`, `river`), the `board`, the `pot` with the bets in front, and `pots` by who can win them; your cards in `my_cards` and what they make in `my_hand`; and each seat's `chips`, `bet`, `folded`, `all_in`, `did`, its `cards` once shown to everyone, `won` when the hand is over and its `place` when it is out. English cards are `{"number": 1 to 13, "suit": "spade" \| "heart" \| "diamond" \| "club"}`, the ace 1. Events: `reparto`, `ciega`, `irse`, `pasar`, `igualar`, `apostar`, `subir`, `devolver` (what nobody matched goes back), `calle` (the next cards), `mostrar`, `pozo`, `afuera` and `resultado`. Assisted, the view's `hint` on your turn is what a `dificil` bot would do, with the `chance` of winning it sees, in %. The rules are [docs/reglamento-poker.md](../reglamento-poker.md).

```sh
GAME=$(curl -s -X POST $API/poker -H 'content-type: application/json' \
  -d '{"assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq '{my_cards, pot, options, hint}'
curl -s -X POST $API/poker/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "igualar"}' | jq '{board, pot, options}'
```
