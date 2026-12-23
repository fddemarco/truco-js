# Letrero (palabras): API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`palabras`) and: `players` (2 to 4), `lengua` (`es`, `en`), `assisted`, `speed`.

The crossword board game. The tiles are dealt once and there are no waits: the bots after you play before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/palabras` | | `PalabrasCreate`: `seats` (2 to 4: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}`), `lengua` (`es`, the default, or `en`: the tiles and the dictionary), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/palabras/{id}/play` | `X-Seat-Token` | `{"kind": "jugar", "tiles": [{"row": 6, "col": 6, "letter": "S"}, ...]}` (each new tile and its square, from 0; `"comodin": true` when a comodín stands for the letter), `{"kind": "cambiar", "letters": ["K", "?"]}` or `{"kind": "pasar"}`, each with `since` | the view (`PalabrasView`), or 400 when it isn't a play. `not in the dictionary: XYZ, ...` names the words that don't count: it is still your turn |

The view has the board in `rows` (13 strings: a letter, in lower case where a comodín stands for it, or `.`), your tiles in `my_rack` (`?` is a comodín), how many are left in the `bag`, each seat's `tiles` and `score`, the `last_play` (its tiles, `words` with their points, `points`, `full_rack`), and `quiet`, the turns in a row without a word, which end the partida at `quiet_limit`. Once `finished`, each seat's `left` tiles, the `adjustment` they made to its score, and the `winners` (several on a tie). Events: `reparto` (`seat` starts), `jugar` (`words`, `points`), `cambiar` (`number`), `pasar`, `fin` and `resultado`. Assisted, the view's `hint` on your turn is what a `dificil` bot would do: a `word`, its `points` and `tiles`, or the tiles to `change`. The rules are [docs/reglamento-palabras.md](../reglamento-palabras.md).

```sh
GAME=$(curl -s -X POST $API/palabras -H 'content-type: application/json' \
  -d '{"lengua": "en", "assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
TILES=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c .hint.tiles)
curl -s -X POST $API/palabras/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "{\"kind\": \"jugar\", \"tiles\": $TILES}" | jq '{rows, last_play, my_rack}'
```
