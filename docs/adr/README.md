# Architecture decision records

One short file per decision that is architectural: wide impact, global effect, or hard to change later. Examples: how state is stored, the API's shape, what runs where (server, browser, offline), security and abuse limits, data that is deleted or kept, dependencies on a hosting plan.

**UI and design decisions never go here**, however wide their effect: the table's look, layout, colours, controls and copy are logged in [ui-decisions/](../ui-decisions/README.md). Other decisions that aren't architectural stay in their own docs too: Modo Fiesta's in [party-mode.md](../party-mode.md) §9, and game rules in the reglamentos.

## How to add one

- Copy [template.md](template.md) to `NNNN-short-title.md`, with the next number.
- Write it in the pull request that makes the decision, and add it to the index below.
- Never rewrite an accepted record. When a decision changes, write a new one and mark the old one `Superseded by NNNN`.

## Index

| #                                                    | Decision                                                                    | Status   | Date       |
| ---------------------------------------------------- | --------------------------------------------------------------------------- | -------- | ---------- |
| [0001](0001-no-bots-stored-on-the-server.md)         | No bots are stored on the server                                            | Accepted | 2026-12-21 |
| [0002](0002-limit-game-creation.md)                  | Limit game creation: 3 open games per address, 5 minutes to fill a lobby    | Accepted | 2026-12-21 |
| [0003](0003-conditional-polls.md)                    | Conditional polls (ETag and 304) instead of push                            | Accepted | 2026-12-21 |
| [0004](0004-edge-rate-limit-and-bot-protection.md)   | Rate limit the API and challenge bots at Vercel's edge                      | Accepted | 2026-12-21 |
| [0005](0005-open-the-app-without-a-password.md)      | Open the app to everyone, without a password                                | Accepted | 2026-12-21 |
| [0006](0006-reward-decisions-and-gate-promotions.md) | Bots learn from what each decision is worth; promotions pass gates          | Accepted | 2026-12-21 |
| [0007](0007-end-games-a-player-left.md)              | End a game 30 seconds after a player leaves                                 | Accepted | 2026-12-21 |
| [0008](0008-fewer-requests-per-table.md)             | Poll every 2 seconds, and one request per hosted bot move                   | Accepted | 2026-12-21 |
| [0009](0009-promote-on-the-test-population-alone.md) | A new champion only has to beat the old one over the test population        | Accepted | 2026-12-21 |
| [0010](0010-client-side-bots-play-every-mode.md)     | Client-side bots play every mode, with a server bot behind each             | Accepted | 2026-12-22 |
| [0011](0011-a-room-becomes-its-game.md)              | An online game starts as a room, in the game's own row                      | Accepted | 2026-12-22 |
| [0012](0012-one-room-for-every-game.md)              | One room for every game, with each game's options told apart by name        | Accepted | 2026-12-22 |
| [0013](0013-one-player-games-run-in-the-browser.md)  | One-player games run entirely in the browser                                | Accepted | 2026-12-22 |
| [0015](0015-word-lists-with-free-licences.md)        | The word game's dictionaries come from free word lists, built into the repo | Accepted | 2026-12-22 |
| [0016](0016-3d-tables-with-threejs.md)               | 3D tables are drawn with three.js, and only show what the rules decided     | Accepted | 2026-12-22 |
| [0017](0017-dice-results-from-the-server.md) | The server rolls the dice, and the throw is a recording turned to land on them | Accepted | 2026-12-22 |
| [0018](0018-conga-is-chinchons-engine-with-other-rules.md) | Conga is chinchón's engine and table with other rules, not a copy | Accepted | 2026-12-22 |
| [0019](0019-poker-is-a-tournament-with-play-chips.md) | Poker is a tournament whose chips live only inside the game | Accepted | 2026-12-22 |
| [0020](0020-the-champion-chooses-its-cards.md) | The champion is a net that sees its cards and chooses which one to play | Accepted | 2026-12-23 |
| [0021](0021-the-app-is-ignitro-and-truco-its-first-game.md) | The app is called Ignitro; its insides keep the name truco | Accepted | 2026-12-23 |
