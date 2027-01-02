# Truco's story mode

One against one, from the neighbourhood league to the World Cup, with Roca as the player's teacher.
It is behind the `story` flag: on in the Android app and off on the site. Switch it on at `/dev`, where a section also starts it at any league.
It is the first thing a new player plays, and what opens the bots of Partida local ([the UI decision](ui-decisions/2026-12-28-the-story-comes-first.md)).

## The rules

- Four leagues, and each opens by winning the one before. In each, everyone plays everyone and only the first goes up.
- The Barrial, the Provincial and the Mundial are double round robins: every rival once, and then all of them again. Each partido counts by itself.
- In the Nacional there is one match against each rival, to the best of five.
- The player meets the rivals in a fixed order, from the easiest to the hardest.
- **A lost partido is never played again.** The league can be, from its first round, as many times as the player wants. A league won stays won.
- Giving a partido up loses it. Closing the app doesn't: it goes on from the league's page. If this device no longer has it, it is lost.
- A league already begun when these formats came goes on with the ones it had, until it is started again.
- A tie of wins is settled by the difference of points: scored less received, over every partido of the league.
- With the same difference too, the first place is settled with one more partido. When more than two tie, the rivals play each other first, and the player whoever is left.
- A partido given up keeps the player's points and gives the rival all of theirs.
- Only the Mundial has a champion to challenge. Finishing first in it opens a series against Tiburón, who is also its last rival. A series lost can be asked for again.
- Winning that series opens the last partido, against Roca: one to 30, as many times as the player wants.

| League     | Rivals | Against each             | Against the champion |
| ---------- | ------ | ------------------------ | -------------------- |
| Barrial    | 3      | twice, one partido to 15 | none                 |
| Provincial | 4      | twice, one partido to 30 | none                 |
| Nacional   | 5      | once, best of 5 to 30    | none                 |
| Mundial    | 8      | twice, one partido to 30 | best of 10, to 30    |

Why these formats: [the record](adr/2026-12-30-only-the-mundial-has-a-champion.md). A best of ten is the first to six: at five each, one more partido decides.

In the Nacional each rival plays another [version of truco](truco-variants.md), from the simplest to learn to the hardest: Mendocino, Tucumano, Cordobés, Bonaerense (to 40), and the reglamento against Barracuda.
The five are the Cinco Flores del truco, each with the name of a flower of their land.
In the Mundial each partido has one of those five versions, drawn at random when the league starts, so a rival can come back with another one. The page says which before it is played.
Tie-breaks and series always go by the reglamento.

## The comics

There are six, each shown once.

- **Chapter 1**, before the Barrial, in two parts with Roca's lesson between them.
- **Chapter 2**, before the Provincial, as soon as it opens: the trip, the table under the ombú and the town.
- **Chapter 3**, in six parts ([the UI decision](ui-decisions/2027-01-01-the-nacional-is-told-region-by-region.md)):
  - before the Nacional, the sign-up for the five regions at once, the Cinco Flores del truco and the train;
  - on arriving at each region, before its Flor: what is played there, a table with the locals, and who waits. Ushuaia's has the bar in the snow.
  - With trips to wait for, a region's part comes when the trip ends. Each is seen once, also if the league is played again.
- **Chapter 4**, before the Mundial: the goodbye at the club, the plane, the door that Roca doesn't go through, and the hall with the cup and its champion.
- **Chapter 5**, after Tiburón's series is won and before the last partido: the last mano, the final that Roca left fifteen years ago against Tiburón, his best student, and the way back to the club.
- **Chapter 6**, after Roca is beaten in the last partido: the night until sunrise, the bluff that he believes, the three old cards and the last match, the new photo, and a chair for everybody.

A curtain opens each chapter on its title and closes at its end ([the UI decision](ui-decisions/2027-01-01-each-chapter-has-a-curtain.md)). Chapter 1's opens on the first part and closes on the second, and chapter 3's closes in Ushuaia.

Why it moves one picture at a time: [the UI decision](ui-decisions/2026-12-27-the-comics-move-one-picture-at-a-time.md).

## Roca's invitation

After chapter 1, Roca says that the player has potential and that there is an open tournament in the barrio ([the UI decision](ui-decisions/2026-12-29-roca-invites-to-the-first-league.md)).

- **"¡Quiero!"**: he explains the format over the league's map, and the league starts.
- **"No quiero"**: he says it's fine, and offers a partido against his other pupil, which counts for nothing, or his first class. The next time the story opens he asks again.

The other leagues have no scene yet: he says it in a few sentences on their page.

## Roca's classes

A class for each league: a few quick questions, each answered once, with the right answer and why ([the UI decision](ui-decisions/2026-12-30-a-class-for-each-league.md)).

| League     | What it asks                                               | Where it is told                                |
| ---------- | ---------------------------------------------------------- | ----------------------------------------------- |
| Barrial    | which card wins, the parda, the envido, the truco, leaving | in the partido where Roca teaches               |
| Provincial | malas and buenas, the falta envido, the retruco            | chapter 2, on the bus                           |
| Nacional   | what each province's truco changes                         | chapter 3, one question in each region          |
| Mundial    | how to play against somebody good                          | chapter 4, on the plane, while the others sleep |

- A class opens with its league, and every open one can be had again from any league's page.
- Beside them there is a partido against Roca's other pupil that counts for nothing, played like that league. In the Nacional and the Mundial it goes by one of their versions of truco, at random, and the button says which.
- The long lessons (`/truco/learn`) are another thing, and all of them are always open but the doctorate.

## Who is who

The player is Novato, and Novata is their first rival.
She can't be chosen until she has a story of her own: the `novataStory` flag brings the choice back, and whoever had begun as her goes on as Novato with all they won ([the UI decision](ui-decisions/2026-12-30-novata-waits-for-her-own-story.md)). What they wear changes with each league won: the hat and the scarf at the start, which are their look everywhere, then a cap, then no scarf, then sunglasses, and black after the Mundial.
The rivals of the first three leagues are relatives of the cast. In the Mundial it is the cast itself, in black, white and gold.

## What is won

What is won can be worn in every game, with its señas, and stays won.
It is chosen in the profile (`/profile`), where the ones still to win say how.

| League     | Finishing first                                   | Beating the champion's series |
| ---------- | ------------------------------------------------- | ----------------------------- |
| Barrial    | its rivals and the barrio's clothes               | none                          |
| Provincial | its rivals and the province's clothes             | none                          |
| Nacional   | its rivals and the country's clothes              | none                          |
| Mundial    | the cast's black, white and gold, and the pupils' | Tiburón's                     |

- The clothes of each league come for Novato and for Novata, whoever the player is.
- Beating Roca gives him as he was. Until then the picker shows a "?", and nothing says that it is his.
- The ten avatars of always are everybody's from the first day, and none is sold. The shop sells clothes for them (`lib/avatar/skins.ts`), never the ones that are won here.
- The seats that nobody chose for get only those ten, and never someone who is already at the table in other clothes.

## What its end opens

Beating Roca opens the doctorate, the last classes of the learning path ([the UI decision](ui-decisions/2027-01-01-a-doctorate-after-the-story.md)). The path shows them locked before, and says only that they open at the end of the story.

## What it opens in Partida local

- Partida local opens after chapter 1, seen and played or skipped.
- Two bots are open from the first day, and each of the others when the player beats a rival who plays like it, or wins their league. The league's page says so.
- The champion's levels open with the last rival of each league, and Roca's strength, the whole champion, with Tiburón.
- Which rival opens which bot is in `frontend/src/lib/story/opens.ts`, worked out from the rivals.

## The map, the trips and the rests

Each league has its map: the barrio, the province of Buenos Aires, Argentina and the world. The rivals are in their towns, and the player travels from one to the next: a dashed line shows the trip, and they are there when it ends.
Only the leagues already open are shown, and flags only in the Mundial.

| League     | A trip to the next rival | The rest before the league |
| ---------- | ------------------------ | -------------------------- |
| Barrial    | 1 minute                 | 1 hour                     |
| Provincial | 5 minutes                | 4 hours                    |
| Nacional   | 30 minutes               | 12 hours                   |
| Mundial    | 1 hour                   | 24 hours                   |

- The clock starts when the partido before ends, and runs with the app closed.
- Skipping what is left costs 20 fósforos for each minute of a trip, and 2 for each minute of a rest, in tens ([the record](adr/2026-12-30-skipping-a-wait-is-expensive.md)). Fósforos are earned with truco's achievements, sharing the app or adding its stickers. They will be sold too ([the record](adr/2026-12-28-fosforos-are-sold-in-packs.md)).
- There is no wait to start the story, between partidos against the same rival, for a tie-break, or in the champion's series.
- The second leg of a league has its trips too, and begins with the one from the last town to the first.
- Starting a league over, won or lost, has the league's rest.
- There are waits only where there are fósforos: with the `shop` flag on, and not for whoever has Ignitro completo. To try them on the site, switch both flags on at `/dev`, which can also give fósforos.

The maps are drawn by `uv run tools/story/maps.py`, from Natural Earth's outlines (public domain); the barrio is made up.

## The rivals

They are in `frontend/src/lib/story/tiers.ts`, each with the bot that plays for them. `mentiroso~50` is the bot `mentiroso` when it takes about half of its cards for others: how the levels in between are made ([the record](adr/2026-12-28-weaker-bots-forget-and-misjudge.md)).
The last rival of each league is truco's champion at the level of its title (`lib/bots/levels.ts`), and Tiburón's is the one right under the whole bot, which only plays without looking at the score. Roca, at the end, has it whole: he wins 60% of partidos to 30 against Tiburón.

The chances were measured with the app's own bots, 1,000 leagues each. A player as good as the bot Contador, and one as good as the national champion, end first this often:

| League     | Contador | National champion |
| ---------- | -------- | ----------------- |
| Barrial    | 70%      | 77%               |
| Provincial | 59%      | 77%               |
| Nacional   | 8%       | 49%               |
| Mundial    | 1%       | 14%               |

The extra partido comes in fewer than 1 league in 100. They were measured with the reglamento against everyone, in the Nacional and the Mundial too. They were measured without [the tells](#the-tells), which help a player who reads them.
After changing a rival's bot, a league's length or its rivals, measure again.

The more partidos, the less luck: the best player of a league wins it more often, and anyone else less.

The other matches of each round are played by the rivals' own bots in the browser, as soon as the player's ends, so the table is true. They go by the reglamento to the league's points, because the bots' sim has no flor.

## The tells

As a mano starts, a rival can get nervous and let a seña slip, before any card is played. It can be false.

| Who              | Manos with one | How many of them are true |
| ---------------- | -------------- | ------------------------- |
| Barrial          | 30%            | all                       |
| Provincial       | 20%            | 75%                       |
| Nacional         | 15%            | 50%                       |
| Mundial          | 15%            | 25%                       |
| Tiburón and Roca | 15%            | 12.5%                     |

- It is rolled once for each mano, and the chances hold over all the manos: one hand in five has nothing to show, and only a false seña can come from it.
- A buen envido is true from 27.
- A false one is what another hand, dealt at random, would show. So no seña is a lie more often than the others.
- The rival waits until their face is at rest again, so it is always seen before they move.
- The same mano always shows the same, also after closing the app.
- **Roca also makes the player's señas back at them**, on top of his own. Nobody says so: it is found by playing him.
- It is only a face. The bots play the same, and none reads the player's.
- There are none in Roca's lesson.
- Outside the story, a bot alone against the player has them too, with the numbers of the league its level is named after (`tellsOf`).
- Roca warns about them before each league, in his own words and with no number.

Why: [the UI decision](ui-decisions/2026-12-31-rivals-let-senas-slip.md).

## The lesson

Between the two parts of chapter 1 the player plays Roca at truco's own table, one against one and to 15, by the reglamento and without flor.

- **The cards are fixed**, eight manos with one lesson each: the cards that win, the first ronda, the envido, the tie that the mano wins, singing the truco, being sung one, leaving in time, and the envido before the truco. After them come manos where the player just plays.
- **It can't be won.** Whatever the player does, Roca gets to match point, in 16 manos at most.
- **It stops at match point**, with the cards of the comic's bluff on the table, and the second part plays that last mano.
- **Each lesson has a question**, answered once: right or wrong, he says why and the partido goes on.
- What can be sung is lit as Roca explains it. Answering and playing a card always are. His envido can only be answered, not raised, while there are lessons left: he never explains a raise.
- Roca never says what he can't know. A hint about the player's cards comes from the narrator.
- "Ya sé jugar" skips the rest and goes on to the second part. It isn't a partido of any league: nothing is won or lost.
- Closing the app leaves it halfway, and the league's page goes back to it. If the table is gone or was given up, it starts again.

## What is missing

- The achievement for beating the champion.
- The three interludes of the comic. They are written in [the script](story-script.md), and [how to ask for its pictures](story-prompts.md) too.
- Novata's own story, with partners and told in songs. It is planned in [its outline](novata-story.md), [its songs](novata-songs.md), [its script](novata-script.md) and [how it looks](novata-look.md).
- With partners: 2 v 2 and 3 v 3.

Why the progress is on the device: [the record](adr/2026-12-27-story-progress-stays-on-the-device.md). Why it looks like this: [the UI decision](ui-decisions/2026-12-27-the-story-is-a-map.md). Why the avatars are locked on the device and not by the API: [the record](adr/2026-12-27-avatars-are-won-on-the-device.md). Why fósforos and not money skip the waits: [the record](adr/2026-12-27-waits-are-skipped-with-fosforos-never-money.md). How the lesson gets its cards: [the record](adr/2026-12-28-a-lessons-cards-come-with-the-table.md), and how it looks: [the UI decision](ui-decisions/2026-12-28-roca-teaches-at-the-real-table.md).
