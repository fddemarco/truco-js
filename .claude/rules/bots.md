---
paths:
  - "frontend/src/lib/bots/**"
  - "frontend/packages/lab/**"
---

# Client-side truco bots and their lab

- **Client-side bots** (`frontend/src/lib/bots/`) run in the browser of whoever hosts the game, on a TypeScript port of the strict engine (`sim/`, ~280x the Python engine's speed;
  one against one and, for team bots, the mano redonda with partners) that the bot lab also runs in Node.
  The Python engine stays the spec and the multiplayer referee;
  `make golden` records seeded Python games and the TS tests must replay them exactly.
  At the table, rated bots (one against one) and team bots (with partners: a core × a fair seña layer, from the setup page's bot builder, kept in the browser 30 days at most) play from the host's browser through `/api/games/{id}/bot`, in every format and mode, Modo Fiesta included: the champion is each mode's own, and the server's bot plays the moments the strict sims can't (`docs/adr/0010-client-side-bots-play-every-mode.md`);
  and the setup page picks them from a grid ordered by Elo, grouped by tier (team bots rated by `pnpm lab team roster`).
- **The bot lab is game-agnostic**: `frontend/packages/lab` (`@juegos/lab`, a pnpm workspace package) runs evaluation, tuning and Elo for any game through a `LabGame` adapter (truco's: `frontend/src/lib/bots/lab/play.ts`);
  a new game's bots get the lab by writing an adapter that passes `checkGame`.
  See `frontend/packages/lab/README.md`.
- **Training material:** a 1 v 1 win against the champion (strict pica-pica, no hints) is sent by the winner's browser to `POST /api/training/wins` (`frontend/src/lib/training.ts`, quietly dropped with no network);
  the record comes from `GET /api/games/{id}/record` (the server's or the offline worker's), the server replays it with the engine (`app/truco/replay.py`) and keeps it in `training_game`, once per game.

## Frontend

- `frontend/src/lib/bots/`: client-side bots and their lab (the /bot-lab skill drives it).
  sim/: a strict-mode engine for the bots (one against one: duel.ts a mano, partido.ts a partido;
  with partners, 2 v 2 and 3 v 3: mesa.ts, a mano redonda (Mesa: mazo per player, nos vamos, señas noticed across the table with noticeP/leakQ and misread with errorE, senasPerTurn per seat between moves, offTurn señas through signalFrom, `forceSeen` to replay them) and MesaPartido;
  golden/parejas.jsonl and redonda.jsonl, replayed by mesa.test.ts), cards and actions as small ints, typed arrays allocated once (`copyFrom` snapshots for search), Rng (seeded sfc32, `mix` for keyed streams;
  `sim/rng.ts` re-exports `@juegos/lab/rng`); a port of backend/app/truco kept equal to it by sim.test.ts, which replays golden/*.jsonl from `make golden` (the Python engine is the spec: change a rule there, run `make golden`, then fix the TS until the test passes).
  bots/: Observation (what one seat may know: the duel with the rival's unplayed cards masked;
  bots never see more), the Bot interface + registry of families built from a JSON BotSpec (family, name, params), random, threshold (the server's strategy and its PRESETS), smart (heuristic v2: card play by ronda, strength counting rondas, score logic), odds (decides every canto on win chances), pimc (sampling search: deals the rival's hidden cards to fit what they said, weighs each deal by how well it explains their moves, plays each legal move out with the odds bot;
  `search: cards` searches only where the odds bot would play a card), rl (a policy learned by self-play: a small net over features of the observation picks the macro action (a card by the smart rule, a canto, an answer);
  weights are a params string; optional rival memory of earlier manos, `Memory`, sized from the weights, whose last three inputs (how often the rival's envido cantos and raises won when querido) older nets ignore;
  `clutch: 1` never folds or goes to the mazo when that alone hands the rival the partido), deep (the champion's family, ADR 0020: a two-layer net that sees the cards one by one and picks which to play;
  `history` stats, set or gru for its memory of the rival; weights in 8 bits as base64), deepsearch (search on top of a deep net;
  lab only, no gain) + odds.ts (the win-chance tables: P(win the envido) by position, tanto and the rival's card shown;
  P(win the mano) by position, rondas, the card on the table and my ranks;
  tables.json, built by `pnpm lab tables`; tables-random.json: the same keys under random card play, pure statistics, the rl bot's inputs;
  tables2.json: v2 keyed also by the rival's cantos). roster.ts + roster.json: the rated bots the table offers (PICKS: the champion at four noise levels, each with a title of its own from titles.ts, the ladder from vecinal to mundial, spare ones included; and some styles, each with Elo and tier;
  `pnpm lab roster` rewrites roster.json from notebook/ratings.json;
  a noise level names its bot in `of`, so the weights are there once).
  host.ts: the host's browser plays client-side bot seats at any table (ADR 0010;
  `HostBots`, loaded on demand by TrucoSession when this browser created the game with some;
  their tokens are in the stored game's `bots`): `rebuild` turns the server's `BotState` into a sim Duel, dealing the rival's hidden cards at random among those that replay the moves, points and tantos said;
  `rebuildMesa` the same with partners; each seat has a one against one bot (`solo`, for a duelo of a pica-pica mano too, seen through `duelState`) and a team bot;
  `decide` returns one of the state's legal codes, or null when nothing replays the mano, and the server's bot plays that move;
  with partners, `rebuildMesa` replays the moves on a Mesa (others' hidden cards dealt to fit, the server's points, tantos said and `seen` señas put in) and `decideTeam` asks a team bot.
  teams.ts: the team bots offered at the table, fair ones only (the champion; TEAM_CORES: threshold styles and random;
  TEAM_LAYERS: live, lean, socio, liar, mute, alone; never the oracle, planner, codes or cliques), `team:<core>@<layer>` keys (the seat's `client_bot`, so a game survives its combination being deleted), and the bot builder's saved combinations (with an optional marker) in localStorage (`teamBots`), dropped 30 days after their last save.
  teamCatalog.ts: the node-safe part (TEAM_CORES with a default marker per style, TEAM_LAYERS, teamKey, labName);
  teamRoster.json: every combination's Elo in 2 v 2 and 3 v 3 (`pnpm lab team roster --units 400`, anchored on team-random = 1000;
  rated on every core, the champion's levels too;
  teamRating, teamPicks: the champion's levels, and per style its strongest layer and playing alone).
  The play page's first screen has a "Bots rivales y compañeros" row opening `?page=rivals`: BotGrid, a grid of cards ordered by Elo in groups by title (Maestros, Avanzados, Principiantes by tier;
  your team builds first, classic bots last) that sets every bot seat;
  rated bots (each with its marker, roster.ts PICKS) only for strict pica-pica, team bots only for strict parejas and redonda, and bot seats default to the strongest the format allows;
  a dice button beside "Empezar partida" (dice.ts) draws every bot seat's bot at random from everything the format seats (the RL champion's levels and every fair team bot included, the random-move baselines left out;
  partners in strict parejas and redonda share one draw) and a free character, and the server draws the characters of seats left on Al azar;
  format cards say which bots each has; its "Bots de equipo" page (`?page=teamBots`) is the builder (TeamBotBuilder).
  advisor.ts: assisted mode's hints (Advisor: the champion, roster.ts CHAMPION = the highest Elo, suggests a move from any seat's BotState, cached per state;
  toGameAction maps a sim code back to the table's move). champions.json: the champion per format + hall of fame.
  Elo lives in `@juegos/lab/elo` (`fit`: ratings from a round robin, Bradley-Terry by maximum likelihood, anchored on random = 1000;
  `update`: the one-game step for players; TIERS low < 1200 <= medium < 1450 <= high).
  bots/team.ts: team bots for a Mesa (TeamObservation: own cards, cards played, cantos and only the señas this seat noticed).
  A team bot is a core strategy (TeamCore: team-random or team-local, the server's local strategy on threshold settings) composed with a seña layer (SenaLayer: what it signals, honestly or lying;
  how it folds the señas it noticed into the Beliefs the core plays on;
  when it overrides the core's card: cover, lean), so any core answers señas the same way and a seña policy is measured alone.
  A team may speak a private code (CODES, the layer's `code` param): partners decode the faces they see, spying rivals read the official meanings;
  1 scrambles, 2 deceives (bravas shown with low faces, weak hands with the ancho de espadas' face).
  LAYERS names the layers (alone, socio, mute, deaf, blind, nocover, lean, liar, lean-liar, coded, trickster);
  other kinds (layerNames): live (reglamento-legal: official señas at their official meanings, true, as often as the table allows, off turn too through TeamBot.signal / SenaLayer.offTurn), clique (a seña protocol: a message every ronda, best card class and tanto then the exact best card, reversed faces, the 3 v 3 hub relays;
  clique-norelay, clique-nolean) and oracle (the clique oracle: sees its partners' cards through TeamObservation.mateHand/mateTanto, which nothing else may read;
  the bound for `pnpm lab team gap`; oracle-beliefs, oracle-cards, oracle-lean12, oracle-nolean, oracle-coarse-rank, oracle-coarse-tanto;
  live-nolean). bots/planner.ts: the joint planner (family planner: one planner over all the team's cards, PIMC over the rivals' hidden cards with double-dummy rollouts;
  `share: 0` is planner-solo, each seat searching alone; TEAM_BOTS planner and planner-solo;
  the bound for `pnpm lab team gap --bound planner`); families team-random, team-local (core alone), socio (local core, socio layer) and composed.
  bots/teamdeep.ts: the `team-deep` family, the 1 v 1 champion's net for one seat of a mano redonda, a net per format (parejas and redonda): it reads the cards played and the cantos by seat, the tantos said and the señas noticed, makes its `layer`'s señas ("live": official and true) and decides the rest itself;
  it never goes to the mazo, since its partners may be people;
  `epsilon` is its chance of a random move (never the mazo).
  At the table it is the champion with partners, `team:champion` and its noise levels `~10`, `~25`, `~50` (TEAM_CHAMPION in teamCatalog.ts): teamChampions.json has a net per format (`pnpm lab team promote <bot> --players 4|6`, then rate it with `pnpm lab team roster`), read only by teamChampions.ts, which the setup page doesn't load;
  in a duelo the seat plays as the 1 v 1 champion at the same level.
  bots/styles.ts: maniac, pasivo, scorekeeper (bars move with the score), mirror (adapts to the rival's habits), noisy (any bot plus random moves with chance epsilon: a difficulty knob).
  bots/caracter.ts: rule bots with people's habits (remador risks more when losing near the end and less when winning, codicioso raises strong hands, zorro traps and bluffs), offered at the table;
  bandit.ts: a bandit over rule bots (`arms`, a JSON list; one arm plays each mano and what the mano did to the chance of the partido decides who plays next;
  `rule` thompson, exp3 or fixed), veleta-2 at the table as Veleta;
  it learns within a partido only, and starts over if the page reloads;
  sparring.ts: sparring partners whose cantos mean something else, in the lab's baselines: trampero (inverted: waits with strong hands to raise, bluffs weak ones early), calculista (leads low, then sings and pays only on the exact share of rival hands it beats), shover (real and falta envido on most hands, tight truco), camaleon (changes style every few manos), derecho (a human's style from three wins over the champion: honest envido raises, truco bluffs once a ronda is won;
  note 0067). bots/locks.ts: exact card-play endgames once the rival hides at most two cards (`solve`: every rival hand that fits the cards out and the tanto said aloud, played out by minimax) and the `lock` family, any bot (`base`) that raises sure wins and stops paying to see sure losses (`cards: 1` also picks every solvable card).
  bots/trap.ts: the `trap` family, any bot (`base`) that raises a last-ronda truco with one strong card left before the rival's last card is played (`strong`, a 2 and up), and optionally slow-plays (`slow`): the leak found by playing the champion by hand (note 0066).
  bots/cfr.ts: cfr (an MCCFR equilibrium table of the 1v1 mano in an abstraction: hand rank classes, tanto bucket, lack buckets, tricks won/lost, cantos;
  info sets missing from the table fall back to another bot; cfr.json, built by `pnpm lab cfr`, imported only by cfr.ts).
  lab/ (Node only, never imported by the app; `node file.ts`, so erasable TypeScript only: no enums or parameter properties, imports with .ts extensions;
  its tests use `// @vitest-environment node`): play.ts (truco's adapter for `@juegos/lab`, `truco`: metrics partido from 0-0, start (partido from a random score, the same for both seats), mano;
  duplicate units: the same cards twice with seats swapped, every stream keyed by seed/unit/game/role so candidates on one seed are paired;
  the workers, eval (`pnpm lab eval`), tuning (cross-entropy over a space file, then a replay on a fresh seed, the only result that counts) and round robins are the package's, see packages/lab below), rl.ts (actor-critic self-play against a league of snapshots and the pool, reward the mano's points, the change in the chance of winning the partido, or whole partidos won (`--partidos 1`, half from random starting scores;
  `--credit 0.5` gives each mano its own change in that chance plus half of the next one's, `--situations 18` draws the score before every mano, `--scramble 0.5` starts half the manos at a random point, the rarest situations first (situations.ts), `--recent 1` adds the rival's last few manos to its memory, `--replay 4` rewards each decision by playing every legal move on the same cards, `--versus 1` prices them by the chance of the partido against that rival instead of against itself), leaks.ts (`pnpm lab leaks <bot>`: its costliest decisions), hedge.ts (`pnpm lab hedge a,b,c`: how little each bot suffers against its worst rivals, and its regret against the best of them), style.ts (`pnpm lab style <bot>`: the share of its moves that differ from each bot of the table, and whether that is a style of its own), improve.ts (`pnpm lab improve --cycles 3`: the self-improving loop for an rl champion, find the champion's leaks, train on them, evaluate on fresh deals, promote a bot that is better), deep.ts (`pnpm lab deep`: trains a deep bot for a fixed time, first imitating a teacher, then against the pool with every legal move replayed;
  `--init champion` goes on from the champion), compare.ts (`pnpm lab compare a,b`: bots side by side on fresh deals, over the pool and over bots held out of training), crew.ts (training, chances and leaks on 4 worker threads: `Crew`, `CrewTrainer`;
  the same bot on any machine); `--pfsp 2` draws the pool bots it loses to more often;
  `--magnet 0.5` adds a KL penalty toward the policy's averaged weights (keeps exploitability down);
  `--nash 1 --nash-from <ratings file>` draws opponents by the Nash mixture of a round robin's meta-game (nash.ts, PSRO);
  a hunter (`--self 0 --league 0 --pool <bot>`) measures a bot's exploitability;
  `pnpm lab rl` gates every iteration with an eval and keeps the best), es.ts (`pnpm lab es`: evolution strategies on an rl net's weights, fitness = partidos won on common deals), cfr.ts (`pnpm lab cfr`: external-sampling MCCFR with regret matching+ on the 1v1 mano, payoff the change in the chance of winning the partido by score), notebook.ts (notes: hypothesis before the run, results, verdict), catalog.ts (bots by name), ratings.ts (round robin of the roster through the package's `roundRobin`, `notebook/ratings.json` + `ratings.md`), nash.ts (the Nash mixture of a saved round robin), team.ts (`pnpm lab team eval <cand> --vs <base> --players 4|6 [--leak q] [--error e]`, `pnpm lab team elo --players 4|6 [--bots a,b]` `pnpm lab team sweep --grid log|linear --compare cand/base/opp;...` and `pnpm lab team gap --layers a,b [--off-turn 1] [--senas-per-turn n]`: each seña layer's share of the clique oracle's gain over playing alone;
  duplicate partidos with the teams swapped, paired over a team pool of homogeneous and mixed-strength lineups, Elo anchored on team-random into notebook/ratings-parejas.md / ratings-redonda.md (only without --bots), a sweep of seña transmission error by leak;
  a team is a lineup `a+b(+c)`, one bot per seat; a bot is a TEAM_BOTS name or `<core>@<layer>`, e.g. `local-sheriff@lean`), mesaGame.ts (team bots as a `LabGame`, so `evaluate` runs them on every core;
  the metric is the table: parejas, redonda, and each `-sin-senas`), teamDeep.ts and teamRun.ts (`pnpm lab team deep --players 4|6`: trains a team net as deep.ts does, its rollouts on a Mesa with partners, some of them pool bots (`--mixed`), some tables without señas (`--mute`);
  start it from a full imitation (`--teach`): from a weak one it learns to gamble the partido;
  `pnpm lab team compare "a;b"`: over the training pool, teams held out of it, and tables without señas), human.ts (`pnpm lab human new|show|move|review|stats`: a person against a bot, one move per command, seeing only their own cards;
  a game is a seed plus the player's moves in notebook/human/<slug>.json, replayed every command;
  a finished partido keeps every mano in the golden games' shape;
  review: both hands, the champion's pick at each of the player's decisions, each mano replayed with the champion in the player's seat), cli.ts (`pnpm lab eval|tune|rl|deep|compare|es|cfr|elo|roster|team|verdict|promote|status|tables|play|human|bots`), bench.ts (`pnpm lab:bench`).
  notebook/: notes/, ideas.md, insights.md, saved bots/ and tuning spaces/
