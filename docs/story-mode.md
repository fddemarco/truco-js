# Truco's story mode

One against one, from the neighbourhood league to the World Cup, with Roca as the player's teacher.
It is behind the `story` flag: switch it on at `/dev`, where a section also starts it at any league.

## The rules

- Four leagues, and each opens by winning the one before. In each, everyone plays everyone once and only the first goes up.
- The player meets the rivals in a fixed order, from the easiest to the champion, who is always the last.
- **A lost partido is never played again.** The league can be, from its first round, as many times as the player wants. A league won stays won.
- Giving a partido up loses it. Closing the app doesn't: it goes on from the league's page. If this device no longer has it, it is lost.
- A tie of wins is settled by the difference of points: scored less received, over every partido of the league.
- With the same difference too, the first place is settled with one more partido. When more than two tie, the rivals play each other first, and the player whoever is left.
- A partido given up keeps the player's points and gives the rival all of theirs.
- Winning a league opens a series against its champion. A series lost can be asked for again.
- Winning the world champion's series opens the last partido, against Roca: one to 30, as many times as the player wants.
- The champion's hints (assisted mode) are never on.

| League | Rivals | A match is | Against the champion |
|---|---|---|---|
| Barrial | 3 | one partido to 15 | best of 3, to 15 |
| Provincial | 4 | one partido to 30 | best of 3, to 30 |
| Nacional | 5 | best of 3, to 30 | best of 5, to 30 |
| Mundial | 8 | one partido to 30 | best of 10, to 30 |

Everything gets longer as the player goes up. A best of ten is the first to six: at five each, one more partido decides.

In the Nacional each rival plays another [version of truco](truco-variants.md), from the simplest to learn to the hardest: Mendocino, Tucumano, Cordobés, Bonaerense (to 40), and the reglamento against the champion.
Tie-breaks and series always go by the reglamento.

## Who is who

The player is Novato or Novata, and the other one is their first rival. What they wear changes with each league won: the hat and the scarf at the start, then a cap, then no scarf, then sunglasses, and black after the Mundial.
The rivals of the first three leagues are relatives of the cast. In the Mundial it is the cast itself, in black, white and gold.

## What is won

What is won can be worn in every game, with its señas, and stays won.
It is chosen in Settings, under Profile, where the ones still to win say how.

| League | Finishing first | Beating the champion's series |
|---|---|---|
| Barrial | Novata, Chispita, the scarf and the barrio's clothes | Cantera |
| Provincial | its rivals and the province's clothes | its champion |
| Nacional | its rivals and the country's clothes | its champion |
| Mundial | the cast's black, white and gold, and the pupils' | Tiburón's |

- The clothes of each league come for Novato and for Novata, whoever the player is.
- Beating Roca gives him as he was. Until then the picker shows a shadow with "???", and nothing says that it is his.
- The ten avatars of always are everybody's from the first day, and none is sold.
- The seats that nobody chose for get only those ten, and never someone who is already at the table in other clothes.

## How it is told

The story is told with comics: full pages of drawings, one drawing for each tap, with a balloon of a few words at most. What matters for later (a photo on the wall, a score) is in the drawings and not in the words.
A comic comes up the first time its league is opened, can be skipped, and can be seen again from the league's page.
The player's character never speaks: it only sings its cantos.

| Comic | When | What happens |
|---|---|---|
| `opening` | before the Barrial | The player walks into the club and bluffs Roca with a four, and he laughs for the first time in years. On the wall, a photo of someone with a 29-3 under it. |
| `provincial` | before the Provincial | Escribana and Promesera greet Roca as an old friend, and he says that they must mean someone else. |
| `nacional` | before the Nacional | Barracuda says that her brother Tiburón never tells how he won his title. |
| `mundial` | before the Mundial | Roca waits outside. The cup's plate says 29-3. |
| `campeon` | after the series against Tiburón | He was losing that final 29 to 3 when his rival got bored and left. At the club, the man of the photo is at Roca's table. |
| `final` | after beating Roca | The same four, and the same laugh. |

They are drawn by `uv run tools/art/comic.py` with the game's own avatars, so a new look of one is redrawn by the script. Why they are like this: [the UI decision](ui-decisions/2026-12-27-the-story-is-told-with-comics.md).

## The map, the trips and the rests

Each league has its map: the barrio, the province of Buenos Aires, Argentina and the world. The rivals are in their towns, and the player travels from one to the next.

| League | A trip to the next rival | The rest before the league |
|---|---|---|
| Barrial | 1 minute | 1 hour |
| Provincial | 5 minutes | 4 hours |
| Nacional | 30 minutes | 12 hours |
| Mundial | 1 hour | 24 hours |

- The clock starts when the partido before ends, and runs with the app closed.
- Skipping what is left costs a fósforo for each minute of a trip, and one for each five minutes of a rest. Fósforos are earned by playing any game, and never sold.
- There is no wait to start the story, between partidos against the same rival, for a tie-break, or in a champion's series.
- Starting a league over, won or lost, has the league's rest.
- There are waits only where there are fósforos: with the `shop` flag on. To try them on the site, switch both flags on at `/dev`, which can also give fósforos.

The maps are drawn by `uv run tools/story/maps.py`, from Natural Earth's outlines (public domain); the barrio is made up.

## The rivals

They are in `frontend/src/lib/story/tiers.ts`, each with the bot that plays for them. `mentiroso~15` is the bot `mentiroso` with 15% of its moves at random: how the levels in between are made.
Each champion is truco's champion at the noise of its title (50%, 25% and 10%), and Tiburón's is 5%. Roca, at the end, has it whole: he wins 58% of partidos to 30 against Tiburón.

The chances were measured with the app's own bots, 1,000 to 2,000 leagues each. A player as good as the bot Contador, and one as good as the national champion, end first this often:

| League | Contador | National champion |
|---|---|---|
| Barrial | 61% | 62% |
| Provincial | 58% | 56% |
| Nacional | 17% | 44% |
| Mundial | 4% | 24% |

The extra partido comes in fewer than 1 league in 100. The Nacional was measured with the reglamento against everyone. After changing a rival's bot, a league's length or its rivals, measure again.

The other matches of each round are played by the rivals' own bots in the browser, as soon as the player's ends, so the table is true. They go by the reglamento to the league's points, because the bots' sim has no flor.

## What is missing

- The achievement for beating champions.
- With partners: 2 v 2 and 3 v 3.

Why the progress is on the device: [the record](adr/2026-12-27-story-progress-stays-on-the-device.md). Why it looks like this: [the UI decision](ui-decisions/2026-12-27-the-story-is-a-map.md). Why the avatars are locked on the device and not by the API: [the record](adr/2026-12-27-avatars-are-won-on-the-device.md). Why fósforos and not money skip the waits: [the record](adr/2026-12-27-waits-are-skipped-with-fosforos-never-money.md).
