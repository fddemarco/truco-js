# Chinchón: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`chinchon`) and: `players` (2 to 4), `deck`, `limit`, `menos_diez`, `reenganche`, `assisted`, `speed`, `party`.

Chinchón adds two routes too:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/chinchon` | | `ChinchonCreate`: `seats` (2 to 4: `{"kind": "human", "name"}`, `{"kind": "bot", "level": "facil" \| "normal" \| "dificil"}` or `{"kind": "client_bot", "client_bot": "heur"}`), `deck` (50 with two comodines, 48 or 40), `limit` (100 or 101), `menos_diez` (default true), `reenganche` (default false), `speed`, `assisted` (default false: hints, as [escoba's](escoba.md)), `party` (Modo Fiesta, as [escoba's](escoba.md)) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/chinchon/{id}/play` | `X-Seat-Token` | `{"kind": "robar", "source": "mazo" \| "pozo"}`, `{"kind": "tirar", "card": {"number": 12, "suit": "espada"}}` or `{"kind": "cortar", "card": ...}`, each with `since` | the view (`ChinchonView`) |

A comodín is `{"number": 1 or 2, "suit": "comodin"}`. The view has the `pozo`'s top card, `pozo_size` and the whole pile (`pozo_cards`, its top last: every card in it was thrown face up), the cards each seat took from the pozo and still holds (`known`), the cards left in the mazo (`stock`), your hand (`my_cards`) and how it splits into juegos (`arrangement`: `melds`, `loose`, `points`), the card you just drew (`drawn`), your legal `moves` (a cut's with the `points` it leaves and whether it is a `chinchon`), each seat's `score`, `out` and `rejoined`, and `last_hand`: how everyone laid down (juegos, cards added to others' juegos, loose cards, points). Events: `reparto`, `robar` (`source`; `card` only from the pozo), `tirar`, `rearmar`, `cortar`, `chinchon`, `fin_mano`, `eliminado`, `reenganche` and `resultado`. The rules are [docs/reglamento-chinchon.md](../reglamento-chinchon.md).

```sh
GAME=$(curl -s -X POST $API/chinchon -H 'content-type: application/json' \
  -d '{"seats": [{"kind": "human"}, {"kind": "bot", "level": "dificil"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
curl -s -X POST $API/chinchon/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d '{"kind": "robar", "source": "mazo"}' | jq '{my_cards, arrangement, moves}'
```

`player_stats` has what each seat did in the whole partida: `cuts`, `menos_diez`, `chinchones` and the `points` its loose cards cost it. Conga's view has it too.
