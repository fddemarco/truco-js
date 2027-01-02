# Checkers: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`checkers`) and: `capture` (`mandatory`, `huff`), `assisted`, `speed`.

Who has the white pieces is drawn, and white starts; a bot plays before your move is answered. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/checkers` | | `CheckersCreate`: `seats` (2: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}`), `capture` (`mandatory`, the default: only the moves that take the most are legal; `huff`: any move is, and the rival may take off a piece that didn't), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/checkers/{id}/play` | `X-Seat-Token` | `{"kind": "play", "path": [42, 35]}` (where the piece is and every cell it lands on) or `{"kind": "huff", "cell": 21}` (one of the view's `huffable`; then you still move), each with `since` | the view (`CheckersView`), or 400 when the move isn't legal |

A cell is a number, row by row, from white's side: 0 is a8, 7 is h8, 56 is a1, 63 is h1. The view has the `pieces` (`id`, `seat`, `cell`, `king`), `moves` (the whole legal moves, only on your turn: `path` and the cells `taken`), `huffable`, `turn`, `quiet_left` (moves with nothing taken until it is draw), `score` (the pieces each seat has taken) and, for each seat, `white`, `pieces` and `checkers`. Events: `deal` (`seat` has the white pieces and starts), `play` (`path`, `taken`, `crowned`), `huff` (`cell`) and `result` (`seat` won, or none for draw; `end` is why: `no_pieces`, `no_moves`, `checkers`, `two_kings`, `no_progress`, `repetition`). Assisted, the view's `hint` on your turn is the move a `hard` bot would make. The rules are [docs/rulebook-checkers.md](../rulebook-checkers.md).

```sh
GAME=$(curl -s -X POST $API/checkers -H 'content-type: application/json' \
  -d '{"assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "normal"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
MOVE=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c '{kind: "play", path: .hint.path}')
curl -s -X POST $API/checkers/$GAME/play -H "X-Seat-Token: $TOKEN" -H 'content-type: application/json' \
  -d "$MOVE" | jq '{to_act, score, moves, events}'
```
