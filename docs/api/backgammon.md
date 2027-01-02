# Backgammon: API

The routes only this game has. Joining, the view, seat resets, ending early and rooms are in the [API guide](../api.md), where `$API` is set too.

In a [room](../api.md#rooms), its `options` are `game` (`backgammon`) and: `target` (1, 3, 5 or 7), `with_cube`, `assisted`, `speed`.

A match is played to `target` points, one game after another. The bots play before your move is answered, and the table passes by itself for whoever can't move. Its two routes:

| Method and path | Headers | Body | Answers |
|---|---|---|---|
| `POST /api/backgammon` | | `BackgammonCreate`: `seats` (2: `{"kind": "human", "name"}` or `{"kind": "bot", "level": "easy" \| "normal" \| "hard"}`), `target` (default 3), `with_cube` (default false: the doubling cube), `speed`, `assisted` (default false: hints) | 201 `{id, host_token, bot_tokens}` |
| `POST /api/backgammon/{id}/play` | `X-Seat-Token` | `{"kind": "roll"}`, `{"kind": "move", "moves": [{"start": 13, "die": 5}, ...]}` (the whole roll, in order) or, with the cube, `{"kind": "double"}` before rolling and `{"kind": "accept"}` or `{"kind": "reject"}` to answer it, each with `since` | the view (`BackgammonView`), or 400 when the move isn't legal |

Points are numbered from each player's own side: 1 to 6 are their home, 24 is the farthest, 25 is the bar and 0 is off the board. The rival's point `p` is your `25 - p`. A move takes a checker from `start` to `start - die`, and both dice have to be played if they can be (four moves with a double).

The view has, for each seat, its `checkers` (26 numbers: how many are off, on each point and on the bar) and `pips` (the steps it has left). `phase` says what `to_act` has to do: `roll`, `move` (then `dice` has the roll) or `answer` to a double. With the cube, `cube` is what the game is played for, `cube_for` who may double (`null`: either), `can_double` whether they may now, and `crawford` that this game has no doubling. `last` is how the previous game ended, and `winner` who won the match. Events: `deal` (`dice`: each seat's first die; `seat` plays them), `roll`, `move` (`moves`: `start`, `end`, `hit`), `pass`, `double`, `accept`, `reject`, `fin` (`win`: `simple`, `gammon`, `backgammon` or `rejection`; `value`: its points) and `result`. Assisted, the view's `hint` on your turn is what a `hard` bot would do. The rules are [docs/rulebook-backgammon.md](../rulebook-backgammon.md).

```sh
GAME=$(curl -s -X POST $API/backgammon -H 'content-type: application/json' \
  -d '{"target": 1, "assisted": true, "seats": [{"kind": "human"}, {"kind": "bot", "level": "easy"}]}' | jq -r .id)
TOKEN=$(curl -s -X POST $API/games/$GAME/join -H 'content-type: application/json' -d '{"seat": 0}' | jq -r .token)
play() { curl -s -X POST $API/backgammon/$GAME/play -H "X-Seat-Token: $TOKEN" \
  -H 'content-type: application/json' -d "$1"; }
play '{"kind": "roll"}' | jq '{phase, dice, hint}'   # 400 if you started: those dice are there already
MOVES=$(curl -s $API/games/$GAME -H "X-Seat-Token: $TOKEN" | jq -c .hint)
play "$MOVES" | jq '{to_act, phase, checkers: .seats[0].checkers}'
```
