# Truco's story mode

One against one, from the neighbourhood league to the World Cup, with Rock as the player's teacher.
It is behind the `story` flag: on in the Android app and off on the site. Switch it on at `/dev`, where a section also starts it at any league.
It is the first thing a new player plays, and what opens the bots of Local match ([the UI decision](ui-decisions/2026-12-28-the-story-comes-first.md)).

## The rules

- Four leagues, and each opens by winning the one before. In each, everyone plays everyone and only the first goes up.
- The Neighborhood, the Provincial and the World are double round robins: every rival once, and then all of them again. Each match counts by itself.
- In the National there is one match against each rival, to the best of five.
- The player meets the rivals in a fixed order, from the easiest to the hardest.
- **A lost match is never played again.** The league can be, from its first round, as many times as the player wants. A league won stays won.
- Giving a match up loses it. Closing the app doesn't: it goes on from the league's page. If this device no longer has it, it is lost.
- A league already begun when these formats came goes on with the ones it had, until it is started again.
- A tie of wins is settled by the difference of points: scored less received, over every match of the league.
- With the same difference too, the first place is settled with one more match. When more than two tie, the rivals play each other first, and the player whoever is left.
- A match given up keeps the player's points and gives the rival all of theirs.
- Only the World has a champion to challenge. Finishing first in it opens a series against Shark, who is also its last rival. A series lost can be asked for again.
- Winning that series opens the last match, against Rock: one to 30, as many times as the player wants.

| League     | Rivals | Against each             | Against the champion |
| ---------- | ------ | ------------------------ | -------------------- |
| Neighborhood    | 3      | twice, one match to 15 | none                 |
| Provincial | 4      | twice, one match to 30 | none                 |
| National   | 5      | once, best of 5 to 30    | none                 |
| World    | 8      | twice, one match to 30 | best of 10, to 30    |

Why these formats: [the record](adr/2026-12-30-only-the-world-has-a-champion.md). A best of ten is the first to six: at five each, one more match decides.

In the National each rival plays another [version of truco](truco-variants.md), from the simplest to learn to the hardest: Mendocino, Tucumano, Cordobés, Bonaerense (to 40), and the rulebook against Barracuda.
The five are the Five Flores of truco (*las Cinco Flores del truco*), each with the name of a flower of their land.
In the World each match has one of those five versions, drawn at random when the league starts, so a rival can come back with another one. The page says which before it is played.
Tie-breaks and series always go by the rulebook.

## The comics

There are six, each shown once.

- **Chapter 1**, before the Neighborhood, in two parts with Rock's lesson between them.
- **Chapter 2**, before the Provincial, as soon as it opens: the trip, the table under the ombú and the town.
- **Chapter 3**, in six parts ([the UI decision](ui-decisions/2027-01-01-the-national-is-told-region-by-region.md)):
  - before the National, the sign-up for the five regions at once, the Five Flores and the train;
  - on arriving at each region, before its Flor: what is played there, a table with the locals, and who waits. Ushuaia's has the bar in the snow.
  - With trips to wait for, a region's part comes when the trip ends. Each is seen once, also if the league is played again.
- **Chapter 4**, before the World: the goodbye at the club, the plane, the door that Rock doesn't go through, and the hall with the cup and its champion.
- **Chapter 5**, after Shark's series is won and before the last match: the last hand, the final that Rock left fifteen years ago against Shark, his best student, and the way back to the club.
- **Chapter 6**, after Rock is beaten in the last match: the night until sunrise, the bluff that he believes, the three old cards and the last match, the new photo, and a chair for everybody.

A curtain opens each chapter on its title and closes at its end ([the UI decision](ui-decisions/2027-01-01-each-chapter-has-a-curtain.md)). Chapter 1's opens on the first part and closes on the second, and chapter 3's closes in Ushuaia.

Why it moves one picture at a time: [the UI decision](ui-decisions/2026-12-27-the-comics-move-one-picture-at-a-time.md).

## Rock's invitation

After chapter 1, Rock says that the player has potential and that there is an open tournament in the barrio ([the UI decision](ui-decisions/2026-12-29-rock-invites-to-the-first-league.md)).

- **"¡Quiero!"**: he explains the format over the league's map, and the league starts.
- **"No quiero"**: he says it's fine, and offers a match against his other pupil, which counts for nothing, or his first class. The next time the story opens he asks again.

The other leagues have no scene yet: he says it in a few sentences on their page.

## Rock's classes

A class for each league: a few quick questions, each answered once, with the right answer and why ([the UI decision](ui-decisions/2026-12-30-a-class-for-each-league.md)).

| League     | What it asks                                               | Where it is told                                |
| ---------- | ---------------------------------------------------------- | ----------------------------------------------- |
| Neighborhood    | which card wins, the tie, the envido, the truco, leaving | in the match where Rock teaches               |
| Provincial | lower half and upper half, the falta envido, the retruco            | chapter 2, on the bus                           |
| National   | what each province's truco changes                         | chapter 3, one question in each region          |
| World    | how to play against somebody good                          | chapter 4, on the plane, while the others sleep |

- A class opens with its league, and every open one can be had again from any league's page.
- Beside them there is a match against Rock's other pupil that counts for nothing, played like that league. In the National and the World it goes by one of their versions of truco, at random, and the button says which.
- The long lessons (`/truco/learn`) are another thing, and all of them are always open but the doctorate.

## Who is who

The player is Rookie, and Novice is their first rival.
She can't be chosen until she has a story of her own: the `noviceStory` flag brings the choice back, and whoever had begun as her goes on as Rookie with all they won ([the UI decision](ui-decisions/2026-12-30-novice-waits-for-her-own-story.md)). What they wear changes with each league won: the hat and the scarf at the start, which are their look everywhere, then a cap, then no scarf, then sunglasses, and black after the World.
The rivals of the first three leagues are relatives of the cast. In the World it is the cast itself, in black, white and gold.

## What is won

What is won can be worn in every game, with its signals, and stays won.
It is chosen in the profile (`/profile`), where the ones still to win say how.

| League     | Finishing first                                   | Beating the champion's series |
| ---------- | ------------------------------------------------- | ----------------------------- |
| Neighborhood    | its rivals and the barrio's clothes               | none                          |
| Provincial | its rivals and the province's clothes             | none                          |
| National   | its rivals and the country's clothes              | none                          |
| World    | the cast's black, white and gold, and the pupils' | Shark's                     |

- The clothes of each league come for Rookie and for Novice, whoever the player is.
- Beating Rock gives him as he was. Until then the picker shows a "?", and nothing says that it is his.
- The ten avatars of always are everybody's from the first day, and none is sold. The shop sells clothes for them (`lib/avatar/skins.ts`), never the ones that are won here.
- The seats that nobody chose for get only those ten, and never someone who is already at the table in other clothes.

## What its end opens

Beating Rock opens the doctorate, the last classes of the learning path ([the UI decision](ui-decisions/2027-01-01-a-doctorate-after-the-story.md)). The path shows them locked before, and says only that they open at the end of the story.

## What it opens in Local match

- Local match opens after chapter 1, seen and played or skipped.
- Two bots are open from the first day, and each of the others when the player beats a rival who plays like it, or wins their league. The league's page says so.
- The champion's levels open with the last rival of each league, and Rock's strength, the whole champion, with Shark.
- Which rival opens which bot is in `frontend/src/lib/story/opens.ts`, worked out from the rivals.

## The map, the trips and the rests

Each league has its map: the barrio, the province of Buenos Aires, Argentina and the world. The rivals are in their towns, and the player travels from one to the next: they wait for a trip in the town they are in, and are in the next when it ends. No line is drawn between them.
The map is after the league: beside it, or on a phone under the button to play and the table of positions.
Only the leagues already open are shown, and flags only in the World.

| League     | A trip to the next rival | The rest before the league |
| ---------- | ------------------------ | -------------------------- |
| Neighborhood    | 1 minute                 | 1 hour                     |
| Provincial | 5 minutes                | 4 hours                    |
| National   | 30 minutes               | 12 hours                   |
| World    | 1 hour                   | 24 hours                   |

- The clock starts when the match before ends, and runs with the app closed.
- Skipping what is left costs 20 matchsticks for each minute of a trip, and 2 for each minute of a rest, in tens ([the record](adr/2026-12-30-skipping-a-wait-is-expensive.md)). Matchsticks are earned with truco's achievements, sharing the app or adding its stickers. They will be sold too ([the record](adr/2026-12-28-matchsticks-are-sold-in-packs.md)).
- There is no wait to start the story, between matches against the same rival, for a tie-break, or in the champion's series.
- The second leg of a league has its trips too, and begins with the one from the last town to the first.
- Starting a league over, won or lost, has the league's rest.
- There are waits only where there are matchsticks: with the `shop` flag on, and not for whoever has Ignitro full. To try them on the site, switch both flags on at `/dev`, which can also give matchsticks.

The maps are drawn by `uv run tools/story/maps.py`, from Natural Earth's outlines (public domain); the barrio is made up.

## The rivals

They are in `frontend/src/lib/story/tiers.ts`, each with the bot that plays for them. `bluffer~50` is the bot `bluffer` when it takes about half of its cards for others: how the levels in between are made ([the record](adr/2026-12-28-weaker-bots-forget-and-misjudge.md)).
The last rival of each league is truco's champion at the level of its title (`lib/bots/levels.ts`), and Shark's is the one right under the whole bot, which only plays without looking at the score. Rock, at the end, has it whole: he wins 60% of matches to 30 against Shark.

The chances were measured with the app's own bots, 1,000 leagues each. A player as good as the bot Contador, and one as good as the national champion, end first this often:

| League     | Contador | National champion |
| ---------- | -------- | ----------------- |
| Neighborhood    | 70%      | 77%               |
| Provincial | 59%      | 77%               |
| National   | 8%       | 49%               |
| World    | 1%       | 14%               |

The extra match comes in fewer than 1 league in 100. They were measured with the rulebook against everyone, in the National and the World too. They were measured without [the tells](#the-tells), which help a player who reads them.
After changing a rival's bot, a league's length or its rivals, measure again.

The more matches, the less luck: the best player of a league wins it more often, and anyone else less.

The other matches of each round are played by the rivals' own bots in the browser, as soon as the player's ends, so the table is true. They go by the rulebook to the league's points, because the bots' sim has no flor.

## The tells

As a hand starts, a rival can get nervous and let a signal slip. It can be false.

| Who              | Hands with one | How many of them are true |
| ---------------- | -------------- | ------------------------- |
| Neighborhood          | 30%            | all                       |
| Provincial       | 20%            | 75%                       |
| National         | 15%            | 50%                       |
| World          | 15%            | 25%                       |
| Shark and Rock | 15%            | 12.5%                     |

- It is rolled once for each hand, and the chances hold over all the hands: one hand in five has nothing to show, and only a false signal can come from it.
- A good envido is true from 27.
- A false one is what another hand, dealt at random, would show. So no signal is a lie more often than the others.
- It lasts 1 second in the Neighborhood, 0.85 in the Provincial, 0.65 in the National and 0.5 in the World, Shark's and Rock's too.
- Nobody waits for it: the rival plays as always, and a card played or a new hand doesn't cut it short. Up to three wait for their turn on the face.
- The same hand always shows the same, also after closing the app.
- **Rock also makes the player's signals back at them**, on top of his own. Nobody says so: it is found by playing him.
- It is only a face. The bots play the same, and none reads the player's.
- There are none in Rock's lesson.
- Outside the story, a bot alone against the player has them too, with the numbers of the league its level is named after (`tellsOf`).
- Rock warns about them before each league, in his own words and with no number.

Why: [the UI decision](ui-decisions/2026-12-31-rivals-let-signals-slip.md).

## The lesson

Between the two parts of chapter 1 the player plays Rock at truco's own table, one against one and to 15, by the rulebook and without flor.

- **The cards are fixed**, eight hands with one lesson each: the cards that win, the first round, the envido, the tie that the hand wins, singing the truco, being sung one, leaving in time, and the envido before the truco. After them come hands where the player just plays.
- **It can't be won.** Whatever the player does, Rock gets to match point, in 16 hands at most.
- **It stops at match point**, with the cards of the comic's bluff on the table, and the second part plays that last hand.
- **Each lesson has a question**, answered once: right or wrong, he says why and the match goes on.
- What can be sung is lit as Rock explains it. Answering and playing a card always are. His envido can only be answered, not raised, while there are lessons left: he never explains a raise.
- Rock never says what he can't know. A hint about the player's cards comes from the narrator.
- "Saltar", at the table for the first 8 seconds, skips the rest and goes on to the second part. It isn't a match of any league: nothing is won or lost.
- Closing the app leaves it halfway, and the league's page goes back to it. If the table is gone or was given up, it starts again.

## What is missing

- The achievement for beating the champion.
- The three interludes of the comic. They are written in [the script](story-script.md), and [how to ask for its pictures](story-prompts.md) too.
- Novice's own story, with partners and told in songs. It is planned in [its outline](novice-story.md), [its songs](novice-songs.md), [its script](novice-script.md) and [how it looks](novice-look.md).
- With partners: 2 v 2 and 3 v 3.

Why the progress is on the device: [the record](adr/2026-12-27-story-progress-stays-on-the-device.md). Why it looks like this: [the UI decision](ui-decisions/2026-12-27-the-story-is-a-map.md). Why the avatars are locked on the device and not by the API: [the record](adr/2026-12-27-avatars-are-won-on-the-device.md). Why matchsticks and not money skip the waits: [the record](adr/2026-12-27-waits-are-skipped-with-matchsticks-never-money.md). How the lesson gets its cards: [the record](adr/2026-12-28-a-lessons-cards-come-with-the-table.md), and how it looks: [the UI decision](ui-decisions/2026-12-28-rock-teaches-at-the-real-table.md).
