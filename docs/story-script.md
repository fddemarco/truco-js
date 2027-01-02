# Truco story mode: the script

It tells the whole end of the story.
What the mode does today is in [story-mode.md](story-mode.md).
The six chapters are in the app, with Rookie as the player (the second, as it was before it was written again): their shots are in `frontend/src/lib/story/comics/`, `opening.ts` and `teacher.ts` for the first, `road.ts` for the second, `country.ts` for the third, `world.ts` for the fourth, `truth.ts` for the fifth and `equals.ts` for the sixth. The three interludes still have to be drawn.
**This is not a prompt.** A row of these tables says what happens, and leaves out what the rest of the document says. How to ask an image model for a drawing is in [story-prompts.md](story-prompts.md).

Eleventh draft: 191 drawings, 179 for the main story and 12 in three optional interludes. 61 of them are transitions that join one scene to the next.

## The story

You are new in town. In your old one you had already beaten everybody, and you want a new challenge. On the first night you sit with the old man nobody plays with, and he destroys you: 29 to 0 in three hands. He is already getting up, bored, when you bluff him with a four. He laughs for the first time in years, and he teaches you.

You are looking for a new table, and Rock has stopped looking. You don’t just learn to beat him: you give him a game worth playing again.

## What happened at 29-3

- **When:** fifteen years before you get to town.
- **Who they were:** teacher and student. Rock taught Shark everything, and Shark was the best student he ever had. He could never beat him.
- **The score:** the final of the World, to 30. Rock had 29 and Shark 3. He needed one point.
- **His cards:** ancho of swords, ancho of clubs and seven of swords. He hadn’t won yet, but he couldn’t lose.
- **Why he left:** his rivals were so afraid of him that it was no longer a game. He had hoped that his best student would make him enjoy truco again, and not even he could. He put his cards face down and walked out.
- **Why Shark is champion:** whoever leaves the table loses the match. The cup was engraved with the score as it stood: 29-3. Nobody has taken it from him since: he is the undisputed champion for fifteen years, until you.
- **What it cost Rock:** he was right about the fear, and wrong to punish everyone for it. Pilgrim, from his own team, reached out to him, and he walked past her.
- **What it cost Shark:** he has been champion for fifteen years because of a final that he was losing, and he never beat the one who taught him. He kept the three cards, and the match for Rock’s last point, which nobody ever laid. He never looked at the cards, because nobody may turn over a rival’s cards.
- **The photo:** Shark with the cup, that same night, a little tired and not smiling. Rock keeps it on the wall of the club because it is the greatest thing a student of his has done, and doesn’t say who it is. You recognise him in chapter 4, by his hair and the cup, when you meet him. The shine only goes in chapter 5, when he has told you how he became champion: Rock wipes the glass. In chapter 1 you don’t know Shark yet, so nobody has to hide him: the shine only covers his face. “Nadie gana con 29” is true, and the one in the photo is who won, with 3.

It explains what Rock does before we know: why he won’t step into the hall, why the bag stays shut, and why he leaves the table in chapter 3. On the first night he was about to do it again, one point short of winning, and your bluff made him sit down.

## What each chapter is for

| Chapter | Its job | What you learn | Where it comes back |
| --- | --- | --- | --- |
| 1. Un cuatro | You and Rock meet | Nothing yet: nerve, and a lip you bite when you lie | The whole of chapter 6 |
| 2. Rumbo al Provincial | A lesson that goes wrong, and then the face to read is Rock’s | To see a rival hesitate, that an itch is only an itch, and when it isn’t | Chapter 3, with Rock, and 4, with Braggart |
| 3. Rumbo al Nacional | You challenge the five Flores at once. On the way you play your teacher as an equal, and it costs him | To decide alone, and not to look at cards that aren’t yours | Chapter 4, with Calculator, and 5, with the old cards |
| 4. Rumbo al Mundial | The pressure, without him | To keep your face still | Chapter 6 |
| 5. 29 a 3 | The truth about Rock | Who your teacher is |  |
| 6. Otro cuatro | The two of you, as equals | To use all of it, and your nerve |  |

## When each chapter is seen

Ignitro is the organisation that runs the four leagues. Each league is a table where everyone plays everyone, and the first one goes up. Only the World has a champion to challenge: whoever finishes first plays Shark a series.

| Seen | Chapter |
| --- | --- |
| Before the first league, the Neighborhood (the one of the neighbourhood) | 1 |
| Before the Provincial, the National and the World | 2, the start of 3, and 4 |
| On arriving at each region of the National, before its rival | The rest of 3, a part in each |
| After finishing first in the Neighborhood, the Provincial and the National: Quarry, Notary, Barracuda, the last rival of each | Their interlude |
| After winning the World and then Shark’s series | 5 |
| After beating Rock | 6 |

The match against Rock isn’t part of the World, which you have already won. The app calls it “El último partido”, one match to 30, with nobody else in it.

## How it is told

- **What is told and what is said go in a box** under the drawing, as in the games of the nineties: who speaks, their face, and the line written letter by letter. One to three lines to a drawing, of some twelve words each. The narrator speaks to you.
- **Over the drawing** there are only calls, a laugh or a score, in six words at most. The other words of chapter 6 below were written before the box: they go in it, and the lines that tell the rest are in the app’s messages (`truco.comic.equals`).
- One drawing at a time fills the screen, always wide (16:9), and the camera may move over it. Each tap brings the next one. The first number of a drawing is its scene.
- A drawing of “the whole width”, “half a page” or “a whole page” is one that needs weight: the player gives it a flash, a slower camera or more time.
- “In slices” is one drawing cut in columns, and the player shows them one after the other.
- Inside a chapter, nothing jumps. Whenever the place or the hour changes, transitions show the way there: the road, the entrance, a look through the window, the door.
- Each transition starts from something in the drawing before it, such as a light, an object or a direction, and ends on what the next one shows.
- A transition has a letter (1.3a comes after 1.3), or a 0 when it opens the chapter. It may have a line of the narrator. Without one it goes on by itself, without a tap.
- **Music:** a piece for each mood of a chapter, which changes with the scene and not with the drawing.
- You never speak. You only sing your calls, and the narrator says what you think.

## How to read the places

Each chapter opens with its places, described like the sets of a play. The table after them says what happens in each one.

- **Left and right** are the reader’s, looking at the page.
- **Where things are never changes** inside a place, whichever side we look from. An object that moves is named in the table.
- **How we see it** says where the reader stands in each drawing.
- **There is no writing** anywhere, only numbers. Signs carry a picture. The one exception is the name IGNITRO, which is the same in every language.

### The score, in matches

Every score on a table is kept with fire matches, as in any club. Four matches make a square and the fifth crosses it from corner to corner, so each closed square is five points.

- **The matches:** new ones, never lit, of pale wood with a red head. Only one is ever lit in the whole story: the last match, in 5.6 of chapter 6. The burning one on your cap is only a badge. They come out of a matchbox that stays by the deck.
- **Where they lie:** flat on the table, in a row in front of whoever won them. Each player has their own row.
- **How each score looks:** 1 is one match. 3 is a square with one side missing. 11 is two closed squares and one match. 22 is four closed squares and two matches. 29 is five closed squares and one with no diagonal: it is one match short of 30.
- **What never changes:** the count is right in every drawing where the whole row is seen. Where the script gives no score, something covers the end of the row.

### Ignitro, who runs the tournaments

- **The name:** IGNITRO, in capitals built out of matches, each letter a little crooked, as in the app. On dark cloth the wood is pale and the heads are red.
- **The logo:** the app’s icon. Two green cat’s eyes on black, over the name in burning matches.
- **The champion’s jacket:** black, with the name across the back from shoulder to shoulder, embroidered match by match. Ignitro gives one to whoever wins the World. Shark has never worn his.
- **The pin:** the icon of the matchsticks, on the left lapel: a burning match between two red heads.
- **At the tournaments:** the name is on the cloth over the door of the hall (chapter 2), over the stage of the theatre (chapter 3), and in bronze over the doors of the World (chapter 4). The logo is on the front of the scoreboard in the old final (chapter 5).
- **Where it never is:** on the old cards, the last match or the empty chair, or on the street of the club. In the club it only comes in on the jacket and its pin.

### Who is in it, and what they wear

- **You:** Rookie in a pale blue hat and a green hoodie, Novice in a pink hat and a lilac hoodie, with two blond bunches. Jeans and canvas shoes with a worn toe. Each league you win changes one thing, as on your avatar in the story.
- **What you wear in each chapter:**
  - **Chapter 1:** a wool beanie with a pom-pom, a red and cream striped scarf with a fringe, and the hoodie.
  - **Chapter 2 and Quarry’s interlude:** a cap with a burning match on its badge replaces the beanie. The scarf and the hoodie stay.
  - **Chapter 3 and Notary’s interlude:** the cap and the hoodie, and no scarf any more.
  - **Chapter 4 and Barracuda’s interlude:** the same, with sunglasses up on the cap.
  - **Chapters 5 and 6:** the cap, the sunglasses, and a black sweater with a high neck instead of the hoodie.
- **The pupil:** the other one, always dressed as on the first night, with the beanie and the same scarf, with sleeves that are too long and a pocket where everything fits.
- **Rock:** in his seventies and thin, with a straight back. A black beret, thick white eyebrows and moustache, a brown cardigan with one button that doesn’t match, a grey shirt closed to the neck, and dark trousers with a crease. He moves slowly and never wastes a gesture.
- **Rock the champion:** no beret, white hair combed back, a wine tie, and the black suit of an Ignitro champion: the name on the back of its jacket and its pin.
- **The regulars of the club:** always the same six. A bald man with a yellow moustache; a woman with a bun and round glasses; a thin man in a red cap; a big man in braces; an old lady with a shawl and a fan; and the barman, with a cloth on his shoulder.

## Chapter 1: Un cuatro

32 drawings, 9 of them transitions. “You” is Rookie or Novice, and “the pupil” is the other one. **×2** marks a drawing made for each of them. The rest of the tags are under Production.

All of them are drawn for Rookie as the player, with Novice as the pupil. Novice’s version is still missing.
Seven of the first plan were left out, because the pictures tell the story without them: 1.1b, 1.2a, 1.3, 1.3d, 2.1a, 2.3a and 5.1. The other numbers stay, because later chapters use them.
The chapter is told in two parts, `opening` until 6.1 and `teacher` from 6.2. Between them the player plays Rock: a match to 15 that can’t be won, where he teaches the basics with fixed hands. It stops at match point, and 6.2 and 6.3 are its last hand. How it goes is in [story-mode.md](story-mode.md#the-lesson).
The places below are how they were asked for. Where a picture is different, the picture wins: start from it when a later chapter comes back to that place.

### The street (1.1, 1.1a, 1.3a, 7.3, 7.3a)

- **Hour and light:** a winter night, near ten. Heavy, slanting rain. Everything is dark blue, except the orange circle of one street lamp and, across the street, the yellow door of the club.
- **On the left:** your building, three floors high. Peeling plaster, a narrow door with two worn steps, iron balconies with dead plants, a drainpipe that overflows. Your window is on the second floor.
- **On the right:** the club, one floor, painted green up to the height of a hand and cream above. Beside it, a closed kiosk with its metal shutter down and a bicycle chained to a post.
- **In the middle:** cobbles with old tram rails that hold the water. By the lamp, a bus stop post, an overflowing bin and a bare plane tree with its roots lifting the pavement.
- **Far away:** low roofs, water tanks, a tangle of cables and one antenna. No other window is lit.
- **What you carry:** a brown leather suitcase with two straps and one broken buckle, and a cardboard box tied with string, its corner already wet.
- **How we see it:** 1.1 from the pavement opposite, at your height, with the bus filling the right side. 1.1a from behind you, looking up. 1.3a from your window, with its frame around the street. 7.3 from in front, walking towards us. 7.3a from above the lamp.

### Your room (1.1c and 1.2)

- **The room:** four steps long. Floorboards, one of them loose, and wallpaper with pale squares where somebody else’s pictures were.
- **On the left:** an iron bed with a bare striped mattress and a folded blanket.
- **At the back:** the only window, tall, with two panes, misted. Below it, a radiator with a towel somebody forgot.
- **On the right:** a small table with one leg propped on a folded paper, a chair, a gas ring and a dented kettle. A wardrobe with its door open and three empty hangers.
- **In the box:** the worn deck on top, tied with a rubber band. Under it, a mate, a jumper and an alarm clock.
- **Light:** in 1.1c only the corridor’s, in a long yellow strip across the floor. From 1.2, the bulb on the ceiling, weak and warm.
- **How we see it:** 1.1c from the window, facing the door. 1.2 from the door: you sit on the suitcase in the middle, with the open box in front of you and the cards in the air.

### The entrance of the club (1.3b, 1.3c)

- **The door:** double, of old wood painted green, with a brass handle polished by hands and a glass pane in each half. Above it, a tin sign with an ancho of swords painted on it, lit by a small curved lamp.
- **On its left:** a wide window, steamed from inside, with half a curtain on a brass bar. Shadows with cards in their hands move behind it.
- **On its right:** two stacked crates of soda siphons, an umbrella stand full of umbrellas, and a cat keeping dry under the ledge.
- **On the ground:** a doormat worn through in the middle, and the yellow light stretched over the wet pavement.
- **How we see it:** 1.3b over your shoulder, from the kerb. 1.3c from inside the window, very near: your nose and one hand on the glass, a clean circle in the steam, and the lamps of the club reflected across your face.

### Inside the club (2.1 to 7.2a)

- **The room:** long and low, deeper than it is wide. A floor of black and cream tiles, wood panels to the height of a chair, and above them cream walls gone yellow with smoke.
- **On the left:** the bar, of dark wood with a zinc top. On it are a coffee machine, a jar of matches for the score, a siphon, a plate of olives and a radio. Behind it, shelves of bottles in front of a spotted mirror, and a hatch to the kitchen. Under the hatch, on the back counter, an iron gas ring with one brass knob, a red rubber hose and a blackened kettle, always full, in plain sight from every table.
- **On the right:** a wall of framed photos of teams, faded pennants, a shelf with four small cups and a rack for coats. Among the photos hangs the old one, in its dark frame, larger than the rest.
- **In the middle:** six square tables with green felt, close together. On each one, cards, squares of matches, glasses, a mate or an ashtray used for olive stones. The chairs are of wood and straw, and no two are the same.
- **At the back:** Rock’s table, alone, with a clear ring of floor around it. Behind it, a round clock and the door to the yard. A lamp with a red tin shade hangs low over it.
- **From the ceiling:** a fan that doesn’t turn, and a red tin lamp over each table.
- **People:** the bald man, the woman with the bun, the man in the cap and the big man play at the nearest two tables. The old lady fans herself by the wall. The pupil sits at the last table before the ring, on the left, with cards in one hand and a sandwich in the other. The barman dries a glass.
- **Light:** warm and orange under the lamps, brown between them. Rock’s table has the clearest light and the most shadow around it.
- **How we see it:** 2.1 from the door, at your height: two backs of heads frame the room, and the eye runs down the tiles to the empty chair. 2.2 from Rock’s side, so that the whole room looks at your back. 5.5a from above, the ring of chairs closing in. 6.3a always from the door. 7.2a from Rock’s empty table towards the street.
- **Later (7.1, 7.2):** the chairs are upside down on the tables and a broom leans on the bar. Only the lamp over Rock’s table is on, and it shines on the glass of the old photo, just where the face is. The hair, the vest and the cup can be seen.

### Rock’s table (2.3 to 6.3)

- **On his side:** his mate, dark and round with a silver bombilla, always by his right hand. A green thermos, dented. His matches, square after square, in a row that grows until it reaches your side.
- **On your side:** nothing but your cards, and later one match.
- **In the middle:** green felt, worn pale in two spots by two pairs of elbows. The deck, with a dark red back, and the cards already played.
- **The chairs:** his has arms and a flat cushion. Yours is the only one in the club with no scratches, because nobody uses it.
- **How we see it:** 2.3, 5.2, 5.4 and 6.1 from your chair, with him in front of us and the clock above his beret. 3.1 and 3.2 from the side, both of you in profile, with the matches between you. 4.1 from your eyes. 4.2 very near, only your mouth and chin. 4.3 from the table, looking up at you, with the whole club behind and a mate in the air. 5.3 from straight above. 5.5 from your chair again, but wide, with every regular in it. 6.3 along his pointing arm.

### What happens in each drawing

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 1.1 | `arrives` | Night and rain. A bus leaves you on a corner with a suitcase and a box. |  | Recién llegás al barrio. Es de noche, llueve y no conocés a nadie.<br>En tu pueblo ya no quedaba quien te ganara al truco. | ×2, KEY |
| 1.1a | `bus` | The bus drives away, and its red lights stretch over the puddles. You look up at an old building, with a key in your hand. |  | Una valija, una caja y la llave de una pieza alquilada. Eso es todo. | ×2, TRANSITION |
| 1.1c | `room` | From inside a dark room, the door opens. You are a shape against the light of the corridor, still holding the box. |  | No es gran cosa. Pero es tuya. | ×2, TRANSITION |
| 1.2 | `shuffles` | The lamp is on: a bare room. You sit on the suitcase and shuffle a worn deck in the air, showing off for nobody. |  | Lo primero que sacás de la caja es el mazo.<br>Las manos te piden una partida, y acá no hay con quién. | ×2, KEY |
| 1.3a | `light` | From your window, the only light in the street: the club. Then the camera opens, and you are already down there, running towards it. |  | Una sola luz en toda la cuadra.<br>Antes de pensarlo dos veces, ya estás corriendo bajo la lluvia. | ×2, TRANSITION |
| 1.3b | `entrance` | The entrance of the club, over your shoulder: a green door, a lamp in the rain, and shadows playing cards behind the steamed glass. |  | Un club de barrio. Adentro hay voces, risas y cartas que golpean la mesa. | ×2, TRANSITION |
| 1.3c | `window` | Your face against the window, with the lamps and the tables reflected over it. You smile. |  | Truco. Justo lo que andabas buscando. | ×2, TRANSITION |
| 2.1 | `club` | Inside, every table is full and loud. The camera goes down the room to Rock, alone, with his mate and an empty chair. |  | Todas las mesas están llenas.<br>Todas menos la del fondo. | KEY |
| 2.2 | `warned` | You go for that chair with your chest out. The pupil pulls your sleeve. |  | **Novice:** ¡Pará! ¿Vas a esa mesa?<br>**Novata:** Ese es Roca. Con él nadie juega. | ×2 |
| 2.2a | `alone` | Rock’s table, from the empty chair. The camera starts on his face and moves away, until we see the back of that chair. |  | Un mate, un mazo y una silla que nadie usa.<br>Hace años que Roca juega solo. | KEY, MOTIF |
| 2.3 | `deals` | You sit down. Rock deals while he fills his mate, and doesn’t look at you. |  | Te sentás igual. Él ceba un mate y reparte, sin mirarte.<br>**Roca:** Una clásica. | ×2, KEY |
| 3.1 | `accepts` | The first hand. You accept everything, delighted. He wins the envido and the vale cuatro: 11 points, two closed squares and one match. | ¡QUIERO! | Primera mano. Te canta de todo, y a todo le decís que sí.<br>Gana el envido y el vale cuatro. Once tantos de un saque. | ×2, KEY, GAMEPLAY |
| 3.2 | `loses` | In two slices, two more hands: 22, and then 29. His last square only lacks the diagonal. You have no matches, and your smile is gone. | 22 a 0 / 29 a 0 | Dos manos más, y la mesa se llena de fósforos. Todos de él.<br>A Roca le falta un tanto. A vos, treinta. | ×2, GAMEPLAY |
| 3.3 | `sighs` | Rock throws his first card of the next hand without looking at it: a twelve. He sighs and starts to get up. |  | **Roca:** Como todos.<br>Tira su carta sin mirarla. Ya se está yendo. | KEY |
| 4.1 | `cards` | Your cards: the five of coins, the four of swords and the four of cups. |  | Mirás tus cartas: un cinco y dos cuatros.<br>Con esto no se le gana a nadie. | GAMEPLAY |
| 4.2 | `lip` | You bite your lip. |  | Te mordés el labio.<br>Pero él no sabe lo que tenés. | ×2, KEY, MOTIF |
| 4.3 | `truco` | You, on your feet, one hand flat on the table. The whole club turns round, and a mate flies. | ¡TRUCO! | Se callan todos. Hasta la radio, parece. | ×2, KEY, GAMEPLAY |
| 5.2 | `folds` | Rock is sitting again. He puts his cards down and slides one match over to you: 29-1. |  | Roca vuelve a sentarse. Por primera vez en la noche, te mira.<br>**Rock:** No quiero.<br>Deja sus cartas y te pasa un fósforo: 29 a 1. | GAMEPLAY |
| 5.3 | `four` | You turn your card over: the four of cups. |  | No hace falta mostrar nada. Igual das vuelta tu carta.<br>Un cuatro. | KEY, GAMEPLAY, MOTIF |
| 5.4 | `trembles` | Rock’s moustache trembles. |  |  |  |
| 5.5 | `laughs` | Rock laughs, and the club stares at him with its mouth open. | ¡Ja, ja, ja! | Hacía años que nadie lo oía reírse. | KEY |
| 5.5a | `ring` | The regulars leave their own cards and drag their chairs over, in a ring around your table. |  | Los demás dejan sus cartas y acercan las sillas. Esto no se lo pierde nadie. | TRANSITION |
| 6.1 | `again` | He is already dealing again, and this time he looks at you. |  | **Roca:** Otra.<br>**Roca:** Pero ahora te miro. |  |
| 6.2 | `bluff` | You bite your lip. | ¡TRUCO! | La misma jugada. Y el mismo labio. | ×2, GAMEPLAY |
| 6.3 | `points` | The ancho of swords on the table: he wins the match. His finger points at your mouth. |  | **Rock:** Quiero.<br>El ancho de espadas. Partido para Roca.<br>**Roca:** Cuando mentís, te mordés el labio. | KEY, GAMEPLAY |
| 6.3a | `hours` | Three slices of the same view, with the clock above it: the ring of chairs gets emptier, the lamps go out one by one, and you two are still playing. |  | Jugás otra. Y otra. Y otra más.<br>El club se vacía, y ustedes dos siguen en la mesa. | ×2, TRANSITION |
| 7.1 | `coat` | Late, chairs on the tables. Rock gets his coat, beside an old photo: somebody with black hair, a vest and a cup, and a shine over the face. Below, 29-3. |  | Es tarde. Roca busca su saco, al lado de una foto vieja.<br>Un reflejo tapa la cara. Abajo dice 29-3. | MOTIF |
| 7.2 | `photo` | You look at the photo. Behind you, the pupil picks up your four from the table and keeps it. |  | ¿Un partido que terminó 29 a 3? Nadie gana con 29.<br>A tu espalda, alguien se guarda tu cuatro de copas. | ×2, MOTIF |
| 7.2a | `leaves` | Rock holds the door. Three shapes against the light of the street, and the rain beyond. |  | **Roca:** Mañana, a la misma hora. Y cuidá ese labio. | ×2, TRANSITION |
| 7.3 | `umbrella` | You leave with Rock under one umbrella. The pupil runs behind, getting wet. |  | **Novice:** ¡Esperen!<br>**Novice:** ¿Y a mí no me enseña? | ×2, KEY |
| 7.3a | `street` | The corner of the first drawing, from above. The umbrella goes away down the street, with the small shape behind it. The chapter closes. |  | Saliste a buscar una partida.<br>Y encontraste un maestro. | ×2, TRANSITION |
| 7.4 | `waits` | The next night, the same picture as 2.2a, and now the camera comes nearer. It is what he says when he wins as the MVP, and here we learn why: he was waiting for somebody. |  | La noche siguiente, Roca ya está en su mesa. La silla de enfrente es tuya.<br>**Rock:** Paciencia. | KEY, MOTIF |

The music: `lluvia`, with rain, from 1.1. `club` from 2.1. `rock` from 2.2a. `match` from 3.1. `silencio` from 4.2, when you bite your lip, until he laughs. `risa` from 5.5, and again from 6.2, where the second part starts. `maestro` from 7.1, with the rain again from 7.2a. `rock` once more at 7.4.

Rock folds to your bluff because one point costs him nothing, and because he hasn’t looked at you all night.

## Interlude: Quarry

Rock’s generous side, which he would deny.

### The kerb outside the club

- **Hour and light:** a clear evening, just after sunset. Violet sky, the street lamp coming on, and the yellow door of the club open behind.
- **What is there:** the same entrance as in chapter 1, dry now. The siphon crates, the cat asleep on top of them, and chairs taken out to the pavement.
- **People:** Quarry sits on the kerb with her elbows on her knees and her cap pulled down, the matches of the lost score in a heap beside her. Rock lowers himself next to her, one hand on his back. You sit on her other side.
- **The alfajor:** round, with dark chocolate, in a gold paper that Rock flattens and folds into a square.
- **How we see it:** 0.1 from across the street. The other three from the cobbles, at the height of your knees, with the three of you in a row.

| Drawing | What we see | Words | Tags |
| --- | --- | --- | --- |
| 0.1 | The pavement outside the club, after the last match. You and Rock come out, and Quarry is sitting on the kerb. |  | NEW ×2, TRANSITION, OPTIONAL |
| 1.1 | Quarry sulks with her arms crossed. |  | NEW, OPTIONAL |
| 1.2 | Rock breaks his only alfajor in two: half for her, half for you. | Gracias, abuelo. | NEW ×2, OPTIONAL |
| 1.3 | You two eat. He folds the empty wrapper. | Estoy a dieta. | REUSE 1.2 (+ wrapper) ×2, OPTIONAL |

## Chapter 2: Rumbo al Provincial

27 drawings, 5 of them transitions.
You learn to see a hesitation, you see them everywhere, and an itch nearly sends you home. Then the one who gives himself away is Rock, and you ask him nothing.

**The app still shows the chapter as it was**, with 22 drawings, until the 19 new ones are made ([the decision](ui-decisions/2027-01-02-chapter-2-is-one-story.md)). Then `road.ts`, its messages and its pictures change together, and so does the line of 2.3 of chapter 3.

- **The question on the form** opens in 2.1 and closes in 4.6: who taught you. First Rock looks away and the line stays empty. Then you point at him, proud, and that is what gives him away.
- **What you learn in the yard** is one rule: an itch itches always, and a lie only shows when they sing. In 5.2 you use it on Rock.
- **Hands and pens that stop in the air** are framed alike: the first rival’s (3.2) and Notary’s pen (4.4).
- **Nobody of the league plays before the league.** You lose and win against strangers with no name, each of them one gesture. The four finalists are only met in 4.1.
- **You ask nothing.** The suit bag is beside you all night, and you don’t open it. Nobody says what Notary wrote.

### The bus station and the road (0.1 to 1.2)

- **Hour and light:** dawn at the station, cold and pink, with a white tube light still on. Midday on the road, flat and bright.
- **The station:** a concrete roof on thin columns, and a bus with its engine running. On the left, a coffee stand with steam. On the right, a bench with two people asleep on each other. Pigeons on the ground.
- **What you carry:** you, the same leather suitcase, its buckle now tied with string. Rock, the long grey suit bag over his arm, held flat so that it doesn’t crease.
- **Inside the bus:** two rows of brown seats with white cloths on the headrests, a net rack full of parcels, a curtain on a string. You and Rock face each other by the window, with the suitcase as a table between your knees. The suit bag sits across the aisle with its belt on.
- **On the misted window:** the score drawn with a finger, in the same squares with a diagonal: a long row on his side and nothing on yours. Behind them, cows, a windmill and a wire fence.
- **How we see it:** 0.1 from the platform, with the pupil’s waving arm in front. 1.1 from the aisle. 1.2 very near the glass: your reflection, and the fields through it.

### The town and its hall (1.3 to 2.3, and 4.1 to 4.6)

- **Hour and light:** a clear morning for the sign-up. For the finalists, late afternoon, still full daylight, with long patches of sun on the floor.
- **Outside:** the hall is the largest building, tall and white, art deco, with a clock. Over its door hangs a white cloth with the name IGNITRO, and strings of small flags cross the street.
- **Inside:** a wide room with a wooden floor, a stage with its red curtain closed, tall windows on the right and rows of tables. The door to the yard is on the left, at the back.
- **The desk:** near the door, with piles of forms, an ink pad, a stamp and a glass with pens. For the finalists, one table with green felt takes its place.
- **The form:** ruled lines with a scribble on each, except one. There is nothing to read on it, and the empty line is always the last.
- **People:** Notary, with a bun, sharp glasses and a purple suit. Pilgrim, in a pale shawl, with her braided crown and its ribbons. Minstrel, with a black hat, a blue neckerchief and his guitar. Scout, with a brown hat, a white beard and a red poncho.
- **Rock never goes in:** he is on the other side of the door in 2.2, 4.5 and 5.5. Chapter 4 says why.
- **How we see it:** 1.3 from high over the street. 1.4 over the shoulders of you two. 2.1 from your side of the desk, looking at her. 2.2 over your shoulder, out through the door. 2.3 very near the form. 4.1 from your place at the table. 4.2 very near the form, as in 2.3. 4.3 from the table, looking at you. 4.4 as 4.1, a little nearer. 4.5 from behind Notary and Pilgrim. 4.6 very near the form, as in 4.2.

### The yard behind the hall (3.1 to 3.8, and 5.1 to 5.4)

- **Hour and light:** midday in 3.1, with the sun in spots through the leaves, and late afternoon in 3.6 to 3.8. Last light in 5.1, blue night in 5.2, late night with only the embers in 5.3, and a pale early morning in 5.4.
- **On the left and at the back:** a big leafy tree, a hedge, a low wall and crates. The bell hangs from a wooden post at the near left.
- **On the right:** the back of the hall, of red brick, with a brown double door and two windows. At the near right, a brick grill.
- **The tables:** wooden, with benches, as many as fit under the trees. On each, a deck and the matches of the score.
- **Rock’s bench:** against the trunk, apart from the tables, in front of the door. On it, his mate, his thermos and the suit bag laid flat.
- **The air:** white fluff from the trees floats in every drawing of the day. It is what makes people itch.
- **People:** strangers of all ages in plain clothes. **The first rival:** a thin man with a thin moustache. **The one who itches:** very big and friendly, with a round red nose and braces. **The last one:** an old lady, small and very straight, with a grey cardigan, a pearl earring and her hands folded.
- **How we see it:** 3.1 from the near corner, as in 3.8, with the whole yard ahead. 3.2 very near his hand. 3.3 four faces, in slices. 3.4 very near his nose. 3.5 low, over the table, with the card huge. 3.6 from your eyes. 3.7 from the side, with Rock behind you two. 3.8 from under the bell. 5.1 from the tables, near the bench. 5.2 the same, by night. 5.3 a little lower, with the glow of the embers from the right. 5.4 from the front, very near the bench.

### What happens in each drawing

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 0.1 | `station` | Dawn at the bus station. Rock carries a long suit bag and you carry your suitcase. The pupil waves from the platform. |  | Ganaste la liga del barrio. La próxima se juega lejos.<br>**Novata:** ¡Traigan algo rico! | DONE ×2, TRANSITION |
| 1.1 | `suitcase` | A bus among cows. You play on a suitcase. The score on the misty window says that Rock wins them all. His long suit bag has a seat of its own. |  | Horas de viaje, una valija de mesa y un mazo.<br>Los tantos van en el vidrio empañado. Todos de Roca.<br>Al lado, una funda larga viaja con asiento propio. De eso no habla. | DONE ×2, MOTIF |
| 1.2 | `reflection` | In the window’s reflection, you hold your lip still with a finger. |  | Practicás en el reflejo: cara seria y labio quieto.<br>Con un dedo se puede. Sin el dedo, todavía no. | DONE ×2, KEY, MOTIF |
| 1.3 | `town` | The main street from above, full of people, and the white hall at its end. |  | El pueblo entero está en la calle, y todos hablan de lo mismo. | DONE, TRANSITION |
| 1.4 | `queue` | The entrance of the hall, from behind the two of you. Through the open doors, a queue and a desk. |  | Ciento doce anotados. Cinco lugares.<br>**Roca:** Andá vos. Yo miro desde acá. | DONE ×2, TRANSITION |
| 2.1 | `asks` | Notary at her desk, her pen ready on the form. She doesn’t look up. |  | **Escribana:** ¿Nombre?<br>**Escribana:** ¿Barrio?<br>**Escribana:** ¿Quién te enseñó? | NEW |
| 2.2 | `tree` | Over your shoulder, through the door: Rock with his back to you and his hands behind him, studying the trunk of a tree. |  | Lo buscás con la mirada.<br>Roca está muy ocupado mirando un árbol. | NEW ×2, KEY |
| 2.3 | `blank` | Very near: the stamp comes down on the form. Every line has its scribble but the last. |  | **Escribana:** En blanco, entonces. Por ahora.<br>**Escribana:** Partidas rápidas. El que pierde dos, se vuelve a casa. | NEW, KEY, MOTIF |
| 3.1 | `yard` | The yard, with tables under the trees and somebody at every one. You look for yours, and Rock sits down on his bench with his mate and the suit bag. |  | Ciento doce no entran en el salón. Las rápidas se juegan en el patio.<br>**Roca:** Acá sí. | NEW ×2, TRANSITION |
| 3.2 | `hesitates` | Very near: the first rival’s hand with a card, stopped in the air. Behind it, out of focus, your face and Rock’s, at your ear. |  | Tu primer rival canta truco. La mano se le queda en el aire.<br>**Roca:** Dudó. | NEW ×2, KEY, MOTIF |
| 3.3 | `tells` | In four slices, four faces with their cards: one coughs, one blinks, one fixes his cap, one swallows. | ¡QUIERO! | Tenía un cinco. Y ahora los ves en todos lados.<br>Uno tose. Querés. Otro parpadea. Querés.<br>Cuatro partidas, cuatro ganadas. | NEW, GAMEPLAY |
| 3.4 | `scratches` | The big man’s face fills the picture. One finger scratches the tip of his red nose, and a bit of fluff floats by. |  | Este canta truco y se rasca la nariz.<br>Ya ni lo pensás. | NEW, KEY, MOTIF |
| 3.5 | `ancho` | Low, over the table: he lays down the ancho of clubs, huge, and his other hand is still scratching. Your smile falls. |  | El ancho de bastos.<br>«Me pica», dice. «Son estos árboles.»<br>**Roca:** A veces, una picazón es una picazón. | NEW ×2, KEY, GAMEPLAY |
| 3.6 | `lady` | Late afternoon, and every other table is empty. The old lady in front of you, very still, her hands folded on her cards. |  | Una derrota más, y a casa. Queda un solo lugar.<br>Toda la partida, las manos quietas. | NEW |
| 3.7 | `ear` | The two of you, near, from the side: one of her fingers goes to her earring. Behind, Rock pours himself a mate and looks at nobody. |  | Canta truco, y se toca el aro.<br>Una picazón pica siempre. Lo de ella, solo cuando canta.<br>Querés. Tenía un seis. | NEW ×2, KEY, GAMEPLAY |
| 3.8 | `bell` | A hand rings the bell. Around your table, everybody turns to it. |  | La campana. Ya están los cinco. | DONE ×2, TRANSITION |
| 4.1 | `rivals` | The four finalists around the green table, seen from your place, with the town behind them. |  | Cuatro ya están en la mesa. El quinto lugar es tuyo.<br>Payador, Baqueano, Escribana y Promesera. | DONE |
| 4.2 | `again` | Very near: your form on the green felt, and Notary’s pen resting on the empty line. |  | **Escribana:** Falta un dato. ¿Quién te enseñó? | NEW, KEY, MOTIF |
| 4.3 | `proud` | You, from the front, with a huge smile and your arm stretched towards the door. |  | Esta vez no queda en blanco.<br>Señalás la puerta, con orgullo. | NEW ×2, KEY |
| 4.4 | `silence` | The same table as in 4.1. All four look at the door. Notary’s pen has stopped in the air, and Minstrel’s hand is flat on his strings. |  | Nadie dice nada.<br>A Escribana, la lapicera se le queda en el aire. | NEW, KEY, MOTIF |
| 4.5 | `beret` | From behind the two of them: Rock, small in the bright door, touches his beret. Pilgrim holds Notary’s arm. |  | Roca se toca la boina. Ellas no se acercan.<br>**Promesera:** Dejalo. Si quiere hablar, sabe dónde estamos. | DONE, KEY, MOTIF |
| 4.6 | `writes` | Very near: Notary writes on the line, and her other hand covers it. |  | Escribana completa el renglón.<br>No te deja ver qué puso. | NEW, KEY, MOTIF |
| 5.1 | `gone` | In the last light, his bench with nobody on it. The mate still steams, next to the suit bag. |  | Cuando volvés a mirar, la puerta está vacía.<br>Dejó el mate por la mitad. Y la funda, que no suelta nunca. | NEW, KEY, MOTIF |
| 5.2 | `bag` | Night. You sit on the bench beside the suit bag. Its zip is a hand away from yours. |  | Todo el día, la boina ni se la tocó. Hasta que lo miraron.<br>Podrías abrir la funda. No la abrís. | NEW ×2, KEY, MOTIF |
| 5.3 | `cardigan` | Very late, with embers in the grill. You sleep on the bench with your arms around the suit bag. Rock, in his shirt, puts his cardigan over you. |  |  | NEW ×2, KEY |
| 5.4 | `mate` | Early morning, the same bench. You wake up under the cardigan. He sits next to you and pours a mate, looking ahead. |  | **Roca:** Se enfrió el mate. Hice otro.<br>No explica nada. Vos no preguntás. | NEW ×2, KEY |
| 5.5 | `doorstep` | From inside the hall: you come in towards us, and Rock stays on the doorstep, in his cardigan, with the suit bag on his shoulder. |  | **Roca:** Se acabaron las rápidas. Ahora, clásicas.<br>Él se queda en la puerta. | NEW ×2 |

**DONE** is a drawing that the app already has and that stays as it is.
`cardigan` is drawn again because the old one is at the asado: its pose stays, and the place changes.
The music: `journey` from 0.1. `match` from 3.1, with `silence` in 3.5 and the match again from 3.6. `rock` from 4.1, with `silence` from 4.4. `master` from 5.1. `match` in 5.5.

Rookie is the player in the first pictures, so the one who waves in 0.1 is Novice.
The prompts to draw it follow [story-prompts.md](story-prompts.md).

## Interlude: Notary

The trouble with only speaking in calls.

### The small dining room

- **Hour and light:** night, with one lamp with a cloth shade low over the table.
- **The table:** round, with a checked oilcloth, a jug of water, three glasses, napkins in a glass and a basket of bread.
- **Around it:** a sideboard with plates standing up, a calendar with only a picture of a horse, a hatch to the kitchen with steam coming out, and a cage with a covered canary.
- **People:** Notary on the left with an order pad and her pen behind her ear. You in the middle. Rock on the right, reading the back of a packet of yerba.
- **How we see it:** 0.1 from the street, through the window and its lace curtain. The rest from the empty side of the table. In 1.2 and 1.3 the pad is large and in front, with its number.
- **The empanadas:** five on an oval metal dish, golden, with twisted edges and steam.

| Drawing | What we see | Words | Tags |
| --- | --- | --- | --- |
| 0.1 | Evening. Through the lit window of a small dining room, the three of you sit down at one table. |  | NEW ×2, TRANSITION, OPTIONAL |
| 1.1 | Notary lost, so she pays. She writes the order down. | ¿Cuántas empanadas? | NEW, OPTIONAL |
| 1.2 | You, very sure. She writes a 2. | ¡ENVIDO! | NEW ×2, OPTIONAL |
| 1.3 | Rock, without looking up. She writes + 3, and five empanadas arrive. | Real envido. | REUSE 1.2 (+ empanadas) ×2, OPTIONAL |

## Chapter 3: Rumbo al National

36 drawings, 13 of them transitions.

You sign up for the championships of the five regions at once, which no challenger has ever done. Then you go to each region, learn how truco is played there, and challenge its champion: one of the **Cinco Flores del truco**. So the trip is the league itself.

Each Flor is called after a flower of their land:

- **Spark, la Jarilla de Mendoza:** the province's flower by law, yellow, on a bush that burns easily.
- **Penumbra, el Lapacho de Tucumán:** the pink tree of every September there.
- **Gambler, la Peperina de Córdoba:** the herb of the hills.
- **Comet, la Margarita de las Dunas:** a yellow daisy of the Atlantic dunes.
- **Barracuda, el Notro de Tierra del Fire:** red as fire in the south, and also called *matchstick*.

It is told in six parts. The first is before the league, and each of the others is seen on arriving at a region, before the matches against its Flor. Nothing in them may say how the matches before went, because the player can have lost them.

On the way, you stop asking Rock with your eyes, and then you play him as an equal. He taught you to see a hesitation. In chapter 2 he gave himself away and you said nothing, and now you sing.

### The theatre (0.1 to 0.4)

- **Hour and light:** a clear city night. Yellow light from the doors falls down the steps, and there are long reflections of cars.
- **Outside:** a grey stone front with six columns, tall doors open, a red carpet worn in the middle and a line of globe lamps. On the steps, ponchos, wool hats with snow, straw hats from the harvest and a man with a box of alfajores.
- **Inside:** a stage with a dark red curtain and one table with green felt under a spotlight. Over the curtain, the name IGNITRO in matches as long as a person. Rows of velvet seats and gold boxes, all full.
- **The desk (0.2):** in the entrance hall, a long table with five piles of forms and five stamps, and a clerk in a waistcoat and sleeve garters, with a pen behind his ear.
- **People:** the five Flores in a line across the stage, each in the clothes of their avatar. Barracuda is the last on the right, with her long mane and a step ahead of the others.
- **How we see it:** 0.1 from across the street. 0.2 from behind you, over the desk. 0.3 from the first row, looking up.

### The train (0.5 to 1.1b)

- **Hour and light:** a cold night with a big moon, then first light, pink on the snow of the peaks.
- **The station:** one platform of planks, a hut with a green lamp, a clock on a bracket, milk churns and a sleeping dog. The train is old, blue and cream, with a red light at the back.
- **The compartment:** two wooden benches face to face, a folding table under the window, a net rack with your suitcase, a brass lamp and a tartan blanket. The suit bag hangs from the hook on the door and swings.
- **The map:** unfolded over the table and hanging over its edge, soft at the folds. Only small pictures on it: mountains, a sugar mill, hills, waves and a snowflake. Matches laid end to end join them and make the route.
- **How we see it:** 0.5 from the platform, running beside you. 1.1 from very far away, the lit windows like a string of beads under the mountains. 1.1a from above the map. 1.1b from the bench, with the window filling the drawing.

### Four places on the way (1.2 to 1.5a)

- **Mendoza (1.2):** late morning, hard sun. Rows of vines run to the mountains, with snow on top. The table is an upturned grape crate and the chairs are three more. Scissors, straw hats, purple hands, wasps on the grapes, a water channel. Three pickers play with you, and Rock eats grapes at the end of the row.
- **The truck (1.2a):** open at the back, with a chain instead of a door. The crates, a spare wheel, a tarpaulin. The road behind goes from yellow to a very bright green.
- **Tucumán (1.3, 1.3a):** the middle of the afternoon, white light and short, dark shade. An inner yard with a well, pots with geraniums, a vine for a roof, a hammock and an iron gate at the back. Six people asleep in deckchairs, on a bench and against the well, one with a hat over the face and one with a cat on the belly. Your rival is awake, and whispers too. The cards are on a folded blanket, so that they make no noise.
- **Córdoba (1.4):** evening, with a red sky over the hills. A table outside a shop, with a jug, peanut shells, salami on paper and a wall of empty crates. Four friends bent double with laughter, one of them slapping the table, one acting out the joke with a chair on his head. Your rival is the only one who isn’t laughing, behind his cards.
- **Mar del Plata (1.5):** a grey morning with a lot of wind. The promenade, with its stone wall and two stone sea lions, striped tents flapping, gulls, green waves with white tops. A folding table with a stone on every card. Your rival holds his hat on. Rock comes from the right with a paper bag of churros and his cardigan blown to one side.
- **How we see it:** each place from a little above the table, always with you on the left and your rival on the right, so that the only thing that changes is where your eyes go. 1.2a from the road, following the truck. 1.3a from the gate. 1.4a from the seat beside yours. 1.5a from very high.

### The bar in the snow (1.5b to 4.3a), before Ushuaia

- **Hour and light:** late night with heavy snow. Inside, the red of the stove, one lamp over your table and the cold blue of the television. In the morning, a white, soft light from everywhere.
- **Outside:** a small house of corrugated iron, painted red, with a chimney, a lamp over the door, firewood stacked by the wall, a sledge and snow up to the window.
- **Inside, on the left:** a bar of planks, with three stools, a shelf with six bottles, a stuffed trout and the television on a bracket at its end, high up over a wide window with frost in its corners. The barman, with a long beard and a thick jumper, watches it with his chin on his hand.
- **On the right:** an iron stove with a kettle on it, wet boots and gloves drying on a cord.
- **The doors:** seen from the stove, the entrance is on the left, with a small window beside it, and the door to the rooms on the right, with a very bright corridor behind it.
- **In the middle:** four small tables. Yours is the nearest to us, with the deck, the matches, his mate, a sugar bowl and a white cup with a blue line. You sit on the left and he on the right. The coffees of the morning come in two brown clay mugs, so that the white cup is always the one on the cards. The suit bag is on a chair of its own.
- **People:** nobody else. Two fishermen left at the beginning, and their glasses are still there.
- **On the television:** Shark in his dark suit, with the gold cup in his arms, and flashes going off around him.
- **How we see it:** 1.5b from the snow, behind you. 1.5c and 3.3a from outside, through the small window beside the entrance. 2.1 from the stove, with the two of you in front and the television above, between you. 2.2 very near his hand. 2.3 from his eyes. 2.4 very near his face, half red and half blue. 3.1 from above the table. 3.1a over your shoulder. 3.2 from your chair: his back, black against the corridor. 3.3 from the table’s height, the cup coming down on the cards. 3.4 the same, in white light. 4.1 to 4.3 from the side, with the window and the snow between you. 4.3a from the door of the bar.

### What happens in each drawing

Rock’s question about each region’s truco comes after what is said in 1.2, 1.3, 1.4 and 1.5. Ushuaia plays by the rulebook, so it has none.

**Before the league (`country`)**

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 0.1 | `theatre` | The entrance of a big theatre in a city, at night. People come up the steps from every side, some in ponchos, some with snow on their hats. |  | La inscripción del Nacional. Llegó gente de todas partes.<br>Son cinco regiones, y cada una tiene su campeonato. | NEW |
| 0.2 | `desk` | The desk. You point at all five forms, and the clerk’s pen falls out of his hand. Rock looks at the ceiling. |  | «¿En cuál te anoto?», pregunta el empleado.<br>Le señalás la primera planilla. Después, las otras cuatro.<br>Se le cae la lapicera. «¿En las cinco?» | NEW ×2, KEY |
| 0.3 | `rivals` | The whole width: the five Flores, presented on the stage. |  | En el escenario presentan a las Cinco Flores del truco.<br>Chispa, Penumbra, Timbera, Cometa y Barracuda.<br>A cada una la llaman como a una flor de su tierra. | NEW |
| 0.4 | `dare` | The five Flores again, nearer, from one end of the row to the other. |  | «Ningún retador se anotó nunca contra las cinco a la vez», dice el empleado.<br>Y te sella las cinco planillas.<br>**Roca:** Cada lugar, su truco. Vamos a aprenderlos. | the picture of 0.3 |
| 0.5 | `platform` | Night at a small station. The train is already moving, and you pull Rock and his suit bag on board. |  | El primer tren sale esa misma noche, y no espera.<br>**Rock:** ¡Cuidado con la funda! | NEW ×2, TRANSITION |
| 1.1 | `train` | A night train under the mountains. |  | Cinco lugares, y en cada uno te espera una Flor. | NEW |
| 1.1a | `map` | Inside the train, on a map without words, Rock lays the last match of the route, from one picture to the next: mountains, a sugar mill, hills, the sea and the snow. |  | **Roca:** Montaña, azúcar, sierras, mar y nieve.<br>**Roca:** En cada lugar, primero aprendés cómo se juega. Después jugás vos. Yo miro. | NEW, TRANSITION |

**Mendoza (`mendoza`)**

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 1.1b | `dawn` | Through the window of the train, first light over rows of vines and white peaks. |  | Cuando te despertás, afuera ya es Mendoza. | NEW, TRANSITION |
| 1.2 | `mendoza` | Mendoza: on grape crates, at harvest. You look at Rock before you play. |  | Mendoza. Una mesa de cajones, en plena cosecha.<br>Antes de cada carta, lo mirás a Roca.<br>**Roca:** Están ricas, las uvas. | NEW ×2 |
| 1.2z | `spark` | Spark between the vines, hands on her hips, beside a jarilla in bloom. |  | Ya sabés cómo se juega acá. Ahora, la del escenario.<br>Chispa, la Jarilla de Mendoza. | NEW |

**Tucumán (`tucuman`)**

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 1.2a | `truck` | The two of you on the back of a truck, among the same crates of grapes. Behind, the vines turn into sugar cane. |  | Atrás quedan las viñas. De a poco, todo es caña de azúcar. | NEW ×2, TRANSITION |
| 1.3 | `tucuman` | Tucumán: a patio at siesta time, everyone asleep around you. You peek at Rock. | truco | Tucumán. Es la hora de la siesta, así que se canta bajito.<br>Espiás a Roca. Duerme con un solo ojo. | NEW ×2 |
| 1.3z | `penumbra` | Penumbra at the only table awake, under pink flowers, her fingers crossed under her chin. |  | En el patio queda una sola mesa despierta.<br>Es la de Penumbra, el Lapacho de Tucumán. | NEW |

**Córdoba (`cordoba`)**

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 1.3a | `tiptoe` | You tiptoe out between the sleepers with your shoes in your hand. Rock holds the gate, and outside a bus is waiting. |  | De Tucumán hay que irse sin despertar a nadie. | NEW ×2, TRANSITION |
| 1.4 | `cordoba` | Córdoba: a table that tells jokes to distract you. You look at your rival, not at Rock. |  | Córdoba. Te cuentan chistes para que no pienses.<br>Pero hay uno que no se ríe. Ese tiene cartas.<br>Esta vez no lo mirás a Rock. | NEW ×2 |
| 1.4z | `gambler` | Gambler laughs and shuffles without looking. A pot of peperina on the table. |  | Los chistes eran para entrar en calor. Falta la que mejor los cuenta.<br>Timbera, la Peperina de Córdoba. | NEW |

**Mar del Plata (`mardel`)**

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 1.4a | `sea` | On the bus again. The hills in the window get lower and lower, until there is only sea, and your nose is against the glass. |  | Las sierras se van achicando, hasta que no queda ninguna. Queda el mar. | NEW ×2, TRANSITION |
| 1.5 | `wind` | Mar del Plata: wind, with stones on the cards. You have already won when Rock arrives with the churros. |  | Mar del Plata. Con este viento, cada carta lleva su piedra.<br>**Rock:** Suit churros. ¿Empezamos?<br>Ya ganaste. | NEW ×2, KEY |
| 1.5z | `comet` | Comet in front of a small blue plane on the beach, pushing the goggles up. Yellow daisies on the dune. |  | Un avión pasa bajito sobre la rambla, y aterriza.<br>Cometa, la Margarita de las Dunas. | NEW |

**Ushuaia (`ushuaia`)**

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 1.5a | `south` | The road south in three slices, with the same small bus in each: along the beach, across the empty steppe, into the first snow. |  | Y después, el sur. | NEW, TRANSITION |
| 1.5b | `snow` | The entrance of a bar, the only light in all that white. The two of you stamp the snow off your boots. |  | La última parada antes de Ushuaia. No hay otra luz en kilómetros. | NEW ×2, TRANSITION |
| 1.5c | `window` | Through its frosted window: a stove, a few tables, and a television over the bar. |  |  | NEW, TRANSITION |
| 2.1 | `bar` | A bar in the snow. You and Rock play. On the television, Shark holds the cup without a smile. |  | Una noche larga, un mazo y nieve. Esta vez jugás contra él.<br>En la tele, un hombre levanta una copa. No sonríe.<br>«Quince años campeón», dice el del bar. «Ese sí que sabe.» | NEW ×2 |
| 2.2 | `still` | Rock’s hand stops in the air, halfway to his mate. |  | La mano de Roca se queda en el aire. | NEW, KEY, MOTIF |
| 2.3 | `truco` | You see it. You don’t look for his permission. | ¡TRUCO! | Dudó. Roca dudó. | NEW ×2, KEY, GAMEPLAY |
| 2.4 | `answer` | The light of the television on his face. He opens his mouth to answer you, and can’t. |  | Roca abre la boca para contestarte.<br>No le sale nada. | REUSE 2.2 (face), KEY |
| 3.1 | `facedown` | He leaves his three cards face down, next to his mate. |  | Deja las tres cartas boca abajo, al lado del mate.<br>**Roca:** Me voy a dormir. | NEW, KEY, MOTIF |
| 3.1a | `walks` | Over your shoulder, he walks away between the empty tables. In front of you are his cards and his mate, still steaming. |  | Nunca lo viste dejar una mano por la mitad. | NEW ×2, TRANSITION |
| 3.2 | `doorway` | His back in a bright doorway. He has stopped, with a hand on the frame. |  | En la puerta, se detiene. Parece que va a decir algo.<br>No lo dice. | NEW, KEY |
| 3.3 | `cup` | You could look at his cards. You put a cup on top of them. |  | El del bar se durmió. Sus cartas están ahí, y nadie te ve.<br>Les ponés una taza encima. | NEW ×2, KEY, MOTIF |
| 3.3a | `lamp` | The frosted window again, from outside. It snows. One lamp is still on, over a small shape with its head on the table. |  |  | REUSE 1.5c (light, + you) ×2, TRANSITION |
| 3.4 | `morning` | Morning. You slept at the table, and the cup is where it was. |  | A la mañana, la taza sigue en su lugar. | REUSE 3.3 (light) ×2 |
| 4.1 | `coffee` | Rock comes back with two coffees. He serves you first. |  | Roca vuelve con dos cafés. El primero es para vos. | NEW ×2, KEY |
| 4.2 | `asks` | He looks at the cards, and at you. |  | **Rock:** ¿No las miraste?<br>Le decís que no con la cabeza. | REUSE 4.1 (face) ×2 |
| 4.3 | `quiero` | He picks them up. | Quiero. | Roca levanta sus cartas. Anoche le quedó algo sin contestar. | NEW, KEY, GAMEPLAY |
| 4.3a | `footprints` | The two of you walk away from the bar. Your footprints go side by side in the new snow. |  | Nadie pregunta quién ganó.<br>**Rock:** Abrigate. | NEW ×2, TRANSITION |
| 4.4 | `barracuda` | Barracuda on the quay with her arms folded, looking down at you. A red notro in the snow. |  | Ushuaia. Se termina el mapa, y queda la última Flor.<br>Barracuda, el Notro de Tierra del Fuego. | NEW |

1.5a is three pictures, one for each slice.
What the box says is in `lib/truco/messages.ts`, in both languages.

## Interlude: Barracuda

How alike the two of you have become.

### The port of Ushuaia

- **Hour and light:** late afternoon, silver and very cold. The sun is almost on the water.
- **What is there:** a stone quay with coils of rope, two red fishing boats, a crane and gulls in a row on the rail. Behind the town, black mountains with snow. Coloured tin roofs go up the hill.
- **The bench:** green, of iron and wood, facing the water. The thermos stands in the middle.
- **People:** you on the left and Rock on the right, both with folded arms, crossed legs, your heads tilted the same way and the same frown. Barracuda, in a long teal coat, comes along the quay with her hands in her pockets.
- **How we see it:** 0.1 from a boat out on the water. 1.1 and 1.3 straight from the front, as symmetrical as a playing card. 1.2 from the bench, looking up at her.

| Drawing | What we see | Words | Tags |
| --- | --- | --- | --- |
| 0.1 | The port of Ushuaia, from far away: snow, boats, and two small shapes on a bench. |  | NEW ×2, TRANSITION, OPTIONAL |
| 1.1 | Ushuaia. You and Rock on a bench, with the same pose and the same frown. |  | NEW ×2, OPTIONAL |
| 1.2 | Barracuda looks at one, and then at the other. | ¿Son familia? | NEW, OPTIONAL |
| 1.3 | The two of you shrug at the same time. |  | REUSE 1.1 (+ arms) ×2, OPTIONAL |

## Chapter 4: Rumbo al World

26 drawings, 11 of them transitions. Its pictures are being made, and what the box says is a first draft.

### Your room and the street, by day (0.1 to 1.1a)

- **Hour and light:** a clear spring morning. Sun in long squares on the floorboards.
- **The room:** the same as in chapter 1, with everything in the same place. Now the bed has a colourful blanket. On the radiator is a plant. On the table are a mate and a stone from Mar del Plata. A horseshoe hangs over the door, a straw hat on the wardrobe, and postcards cover the pale squares on the wall.
- **On the bed:** the leather suitcase, with a new buckle and stickers of a vine, a wave and a snowflake.
- **The street:** the same as in chapter 1, dry. The plane tree has leaves, the kiosk is open with its fruit outside, and children play with a ball on the rails. In front of the club, a black and yellow taxi with its boot open.
- **People:** the six regulars on the pavement, the barman with his cloth, and Quarry sitting on the siphon crates. The pupil is nearest to you, with a hand in the pocket.
- **How we see it:** 0.1 from the door. 0.2 from the window, framed like 1.3a of chapter 1. 1.1 from the taxi, with the pupil and you in front and everyone behind. 1.1a from the back seat, with your head and the four against the glass.

### The airport and the plane (1.1b to 1.3a)

- **Hour and light:** white noon at the airport. On the plane, blue half-dark, and then a round beam of sun.
- **The airport:** a very high hall with a shiny floor. A counter with a belt and scales, a queue between ropes, trolleys, and a wall of glass with a white plane behind it. On the counter, a clerk holds out both arms for the suit bag, and Rock hugs it.
- **The plane:** three seats in a row. You by the window, Rock in the middle, and the suit bag in the third seat, upright, with its belt on. Trays closed, a blanket, two plastic cups. In the rows behind, open mouths, eye masks and a baby who is wide awake.
- **How we see it:** 1.1b from behind the counter. 1.2 and 1.3 from the row in front, looking back at the three seats. 1.3a through the window, with your sleeping forehead on one side.

### The building and its corridor (1.3b to 2.4a)

- **Hour and light:** a cold, clear morning, with shadows as sharp as knives.
- **Outside:** a palace of pale stone. Twenty steps, eight columns, bronze doors three times your height with the name IGNITRO over them, and a row of flags of many countries moving in the wind. A fountain on the left, black cars on the right.
- **The corridor:** very long, with a polished marble floor that reflects everything and a dark red carpet down the middle. Tall windows on the left. On the right, marble heads on pedestals, all of them serious.
- **At the end:** a red rope between two brass posts, and two doors open to the light of the hall. On the right of the rope, a wooden bench with a green cushion, against the wall. On the left, the doorman’s stool with his folded newspaper.
- **People:** the doorman, very old, in a long blue coat with gold buttons and white gloves. Two players go by with their eyes on the floor.
- **How we see it:** 1.3b from the foot of the steps. 1.3c from behind the two of you. 2.2 from the side, with the rope across the drawing. 2.3 from inside the hall: Rock’s shoes on one side of the rope, yours on the other. 2.4 very near, his hands on your hood. 2.4a over your shoulder, with the bench in the light of a window.

### The hall of the World (2.1, 2.4b to 4.1)

- **Hour and light:** no window. Cold white light from above, the same everywhere, until the lamps go out.
- **The room:** as big as a railway station, with an iron and glass roof painted over in grey. The floor is black and shines.
- **In the middle:** forty tables in straight rows, all the same, each with dark blue felt, two chairs, a new deck and a closed matchbox. No mates, no food, no coats.
- **On both sides:** steps with empty seats up to the roof.
- **At the back:** a round clock as tall as two people, and under it the cup in a glass case with its own light. The cup is gold, with two handles and a wide foot, and a plate that says 29-3. Behind it, a door with a dark curtain.
- **People:** forty or fifty players, straight and silent, with their hands on their knees. Judges in grey, with a white glove on the right hand.
- **The practice tables:** Braggart leans back in his chair, with his coat open and a star in each eye. Calculator sits very straight, with thin round glasses that reflect three cards.
- **How we see it:** 2.1 from the doors, at your height, with the rows going away to the clock. 2.4b from above, the only small shape that moves. 3.1 from behind the cup, with your face through the glass. 3.3 and 3.4 from the front of the case: your face, the cup and Shark’s reflection on top of each other. 3.4a from under the clock. 3.5 and 3.6 from your chair. 3.6a from the highest step. 4.1 and 4.1a with four tall slices each, one for each player, lit from above against black.

### What happens in each drawing

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 0.1 | `packing` | Your room, no longer bare: a mate, a plant, a horseshoe, a stone from the sea. You close the suitcase on the bed. |  | La pieza ya no está vacía: cada viaje dejó algo.<br>Cerrás la valija. Esta vez vas más lejos que nunca. | NEW ×2, TRANSITION |
| 0.2 | `taxi` | From your window, the club by day. A taxi waits at the entrance with its boot open, and people are coming out to the pavement. |  | Abajo te espera un taxi. Y no es lo único que te espera. | NEW, TRANSITION |
| 1.1 | `goodbye` | The club says goodbye. From a pocket, the pupil takes the four of the first night, one corner bent, and gives it to you. |  | El club entero salió a despedirte.<br>**Novata:** Tomá. Para la suerte.<br>Es el cuatro de la primera noche. Lo guardó todo este tiempo. | NEW ×2, MOTIF |
| 1.1a | `wave` | Through the back window of the taxi, the club and everyone waving get smaller. You are holding the four. |  | El barrio se hace chiquito. El cuatro viaja en tu mano. | NEW ×2, TRANSITION |
| 1.1b | `airport` | The airport, with a plane behind a wall of glass. Your suitcase goes away on the belt, and Rock won’t let go of his suit bag. |  | Tu valija se va sola por la cinta.<br>**Roca:** La funda viaja conmigo. | NEW ×2, TRANSITION |
| 1.2 | `plane` | The plane, everyone asleep. Rock has a hand on the zip of the suit bag. |  | Rumbo al Mundial. Todo el avión duerme.<br>Roca, no. Tiene la mano en el cierre de la funda. | NEW ×2, MOTIF |
| 1.3 | `pretend` | He sees that you are awake. You both pretend to sleep. |  | Se da cuenta de que lo mirás. Los dos se hacen los dormidos.<br>**Rock:** Si no dormís, contestá. | REUSE 1.2 (face) ×2 |
| 1.3a | `landing` | Morning light in the plane’s round window. Below, a city with no end. |  | Amanece. Allá abajo hay una ciudad que no termina nunca. | NEW, TRANSITION |
| 1.3b | `palace` | The entrance of the building, from the foot of its steps: columns, flags of many countries, and the two of you very small. |  | El Mundial. Vinieron de todas partes, y nadie se saluda.<br>**Roca:** Muchos escalones para jugar al truco. | NEW ×2, TRANSITION |
| 1.3c | `corridor` | A long corridor, from behind you. At the end are a rope and two open doors, with a bright room beyond. |  | Cuanto más cerca está la puerta, más despacio camina Roca. | NEW ×2, TRANSITION |
| 2.1 | `hall` | The whole width: a huge hall, rows of tables, one clock. Nobody talks. |  | Cuarenta mesas y un solo reloj.<br>Ni un mate, ni una risa. Nadie habla. | NEW, KEY |
| 2.2 | `doorman` | The old doorman sees Rock and lifts the rope, without asking for his pass. |  | El portero ve a Roca y levanta la soga. No le pide el pase. | NEW |
| 2.3 | `rope` | Rock doesn’t step over it. |  | Vos ya cruzaste. Roca, no.<br>**Rock:** Yo espero acá. | NEW ×2, KEY |
| 2.4 | `hood` | You pull his sleeve. He straightens the hood on your shoulders. |  | Le tirás de la manga. Él te acomoda la capucha.<br>**Roca:** Ya sabés. | REUSE 2.3 (+ hands) ×2 |
| 2.4a | `bench` | You step over the rope and look back. Rock sits down on a bench by the door, with the suit bag on his knees. |  | Se sienta en un banco, con la funda sobre las rodillas. | NEW ×2, TRANSITION |
| 2.4b | `alone` | You walk alone between the rows of tables. Something golden shines at the end. |  | De este lado de la soga, nadie te habla al oído.<br>Al fondo, algo brilla. | NEW ×2, TRANSITION |
| 3.1 | `cup` | Alone, in front of the cup. Its plate says 29-3. |  | La copa del mundo. En la chapa hay un resultado: 29-3. | NEW ×2, MOTIF |
| 3.2 | `memory` | You remember the photo in the club, and the shine over the face. |  | Ya viste esos números, en el club, debajo de una foto vieja.<br>Un reflejo tapaba la cara. | REUSE chapter 1, 7.1 (light), MOTIF |
| 3.3 | `shark` | In the glass of the case, Shark is behind you. |  | **Shark:** ¿Te gusta?<br>Es Tiburón, quince años campeón. Nadie le pudo ganar.<br>El mismo mechón, la misma copa. El de la foto del club es él. | NEW ×2, KEY |
| 3.4 | `loveless` | He looks at the cup without love. |  | **Shark:** A mí tampoco.<br>Mira la copa como se mira una deuda. | REUSE 3.3 (face) ×2 |
| 3.4a | `clock` | The one clock strikes the hour. Shark walks away, and all over the hall people sit down to practise. |  | El reloj da la hora. Tiburón se va, y todos se sientan a practicar. | NEW, TRANSITION |
| 3.5 | `nose` | A practice table. Braggart scratches his nose at you. You don’t smile, and you don’t bite your lip. |  | Fanfarrón se rasca la nariz para hacerte reír.<br>No te reís. Y no te mordés el labio. | NEW ×2, KEY, MOTIF |
| 3.6 | `glasses` | Another. Calculator’s cards are reflected in her glasses. You look away. |  | En los anteojos de Calculadora se reflejan sus cartas.<br>Mirás para otro lado. | NEW ×2, KEY |
| 3.6a | `lamps` | The lamps go out row by row, until only one table is lit. The players look up. |  | Las luces se apagan, fila por fila. Queda una sola mesa. | NEW, TRANSITION |
| 4.1 | `four` | Half a page: the first four, a slice each. |  | Fanfarrón, Maníaca, Cazadora y Cabulera. | NEW, KEY |
| 4.1a | `champion` | Half a page: the other four, and Shark the last. |  | Sombra, Calculadora y Voltio. Y el último, Tiburón. | NEW, KEY |

Rock’s class of the World comes after 1.3, in the dark of the plane (`teaches`).
The World is played in this hall.

## Chapter 5: 29 a 3

27 drawings, 11 of them transitions. What the box says is a first draft.

### The hall, after the last match (0.1 to 1.3a, 3.1 to 3.4)

- **Hour and light:** night. Everything is dark, except one white cone over the table in the middle.
- **What has changed:** the other tables are gone, and the steps are full to the roof. The cup is out of its case, on a small stand beside the table.
- **On the table:** blue felt, your six closed squares of matches, his row with its last square open, the cards of the last hand, and a glass of water he hasn’t touched.
- **After it:** confetti of every colour on the floor, on the felt and in Shark’s hair. Forgotten scarves on the empty seats, and a man with a broom far away.
- **Shark:** the black, white and gold of the World, as in chapter 4, his strand of hair over his forehead and heavy eyelids. In the inside pocket, on the side of the heart, the three old cards and the last match.
- **The door:** the corridor is dark now. The rope is on the floor. On the bench with the green cushion there is only the beret, in the light of the moon.
- **How we see it:** 0.1 from the last row, over many heads. 1.1 from the table, with your hand huge in front. 1.2 and 1.3 from your chair. 1.2a from the steps. 3.1 and 3.2 very near his hands. 3.3 with the cup and the doorway inside the pupils of your eyes. 3.3a running beside you. 3.4 from the corridor, facing you, with the bench in front.

### The final, fifteen years ago (2.1 to 2.5)

- **Hour and light:** sepia, like an old photograph, with white edges. The only light comes from the lamp over the table and from the door at the back.
- **The room:** an older hall, of wood, with a gallery all around it. Paper streamers, spittoons, smoke under the ceiling and hats everywhere. People stand on the chairs.
- **The scoreboard:** a big dark board on an easel, with wooden matches as long as an arm hung on nails. On the left, five closed squares and one with no diagonal. On the right, three sides of a square. On its frame, the Ignitro logo.
- **The table:** green felt, a deck and an open matchbox. One ordinary match is already out of the box, alone on the felt, waiting for the last point: it is the last match. The score isn’t here but on the board, for everyone to see. The cup stands behind it, with its plate still blank.
- **People:** Rock, of whom we see only the hands, the black sleeves, the wine tie and the pin. Shark, young, with his collar undone and sweat on his forehead. In the front row, Pilgrim, with dark hair and one ribbon, next to an empty chair with her shawl on it. Notary at her side. A judge with a large moustache.
- **How we see it:** 2.1 from the table, with the hands below and the board above. 2.2 from Rock’s eyes. 2.3 from above the table, with the cards at its very edge. 2.4 from Shark’s chair, the same doorway as in chapter 3, but this back wears the champion’s jacket, with the name across it. 2.5 from the public, looking up. 2.5a from straight above the three cards and the match, the old wood on the left half and the blue felt on the right.

### The way home (3.4a to 4.1)

- **The plane:** the same three seats. You by the window, the beret on the middle seat, and the third one empty. A tray with food you haven’t touched.
- **The bus:** the same as on the first night, seen from inside. Wet black windows, orange lamps going by, and rows of empty seats. The driver’s eyes in the mirror.
- **The street:** exactly as in chapter 1, with the rain in the same direction, but it is later and the club’s lamp is out.
- **How we see it:** 3.4a from the row in front. 3.4b from the driver’s seat. 4.1 from your window again, as in 1.3a of chapter 1, with you standing in the middle of the cobbles.

### The club, dark (4.1a to 5.1)

- **Hour and light:** past midnight. One lamp, the one over Rock’s table, and the grey of the rain in the window.
- **What is there:** the club of chapter 1, tidy. Chairs upside down on five tables, the floor still wet from the mop, the bar clean, the clock ticking. A line of wet footprints goes from the door to the back.
- **On the coat rack:** the suit bag, long and grey, with its zip open to the bottom and an empty hanger inside. It drips on the tiles.
- **On the wall:** the old photo, straight in front of us, without the shine. Shark from the waist up, very young, as in the final: black hair with one loose strand, black vest, white shirt, dark tie, the cup in his hands. He isn’t smiling, and his eyes are half closed: a little tired, no more. Under it, 29-3.
- **At the back:** Rock’s table with the green felt, his mate, the thermos, the deck and a matchbox. Two chairs, and the one without scratches is pulled out a little.
- **How we see it:** 4.1a and 4.1b as in chapter 1. 4.1c from the floor, along the footprints. 4.2 from the bar. 4.2a and 4.3 from very near the photo, in exactly the same place. 4.3a the same photo, with the reflection in its glass. 5.1 from the empty chair, a little above it: Rock in the centre, in the suit, his hands crossed on the deck, looking straight at us.

### What happens in each drawing

| Drawing | Shot | What we see | Over the picture | In the box | Tags |
| --- | --- | --- | --- | --- | --- |
| 0.1 | `stands` | The hall, full and silent, from the last row. Everybody is looking at the one lit table. |  | La última mano del Mundial. Nadie respira. | NEW, TRANSITION |
| 1.1 | `card` | Your last card hits the table. Confetti. |  | Tu última carta pega en la mesa. Sos campeón del mundo. | NEW ×2, KEY, GAMEPLAY |
| 1.2 | `smile` | Shark smiles for the first time. |  | **Tiburón:** Por fin.<br>Es la primera vez que lo ves sonreír. | NEW |
| 1.2a | `emptied` | The last people leave the hall. You and Shark stay with the cup between you, and confetti on the floor. |  | La gente se va. Quedan vos, él y la copa. | NEW ×2, TRANSITION |
| 1.3 | `plate` | He turns the cup, so that you see the plate: 29-3. |  | **Shark:** ¿Ves el resultado?<br>**Tiburón:** El tres soy yo.<br>**Tiburón:** Y el 29, mi maestro. | NEW, KEY, MOTIF |
| 1.3a | `sepia` | Closer and closer to the plate, in three slices. The gold turns to sepia, and the lines of the engraved 29 and 3 become matches: five closed squares and an open one, and three alone. |  |  | NEW, TRANSITION |
| 2.1 | `board` | In sepia: the scoreboard, 29 and 3 in matches. The 29 lacks only its last diagonal. On its side, only two hands. Between the players, one match waits on the felt. |  | Quince años atrás. A uno le faltaba un solo tally. | NEW, KEY, GAMEPLAY |
| 2.2 | `sweat` | Shark, younger, sweating. Behind him nobody breathes. |  | Enfrente, un Tiburón muy joven ya no tenía nada que hacer.<br>Todo lo que sabía se lo había enseñado el otro. | NEW |
| 2.3 | `leaves` | The two hands leave three cards face down, away from the play, next to the match that waits. |  | Dejó las cartas sin mostrarlas.<br>«Así no tiene gracia», dijo. | NEW, KEY, MOTIF |
| 2.4 | `walkout` | A back in a bright doorway, with IGNITRO across the jacket. In the front row, Pilgrim reaches out to him, next to the chair she was keeping. Notary looks away. |  | Ella le guardaba la silla. Él pasó de largo. | REUSE chapter 3, 3.2 (+ the jacket and the two of them), KEY |
| 2.5 | `judge` | A judge lifts Shark’s arm. With his other hand, Shark covers the three cards and the match, before someone turns the cards over. |  | «El que se va, pierde», dijo el juez.<br>Y Tiburón tapó las cartas, para que nadie las diera vuelta. | NEW, KEY, MOTIF |
| 2.5a | `years` | The same three cards and the same match, half in sepia and half in the colours of today, under the same hand, now older. |  | Desde ese día no las soltó.<br>**Tiburón:** Quince años campeón. Y a él nunca le pude ganar. | NEW, TRANSITION |
| 3.1 | `string` | Today. Shark takes out the three cards, tied with a string that has never been undone. The match, still not lit, is tied on top of them. |  | **Tiburón:** Le faltaba un tanto.<br>El fósforo de ese tanto nunca llegó a la mesa. | NEW, KEY, MOTIF |
| 3.2 | `given` | He puts them in your hand, still face down. |  | **Tiburón:** Nunca las miré.<br>**Tiburón:** Se las vas a devolver vos. | REUSE 3.1 (+ your hand) |
| 3.3 | `remember` | You remember: a cup over three cards, a back in a bright doorway. |  | Una taza sobre tres cartas. Una espalda en una puerta.<br>El maestro de él es el tuyo. | REUSE chapter 3, 3.3 (light) ×2 |
| 3.3a | `run` | You run between the empty rows with the three cards and their match in your hand. Confetti flies up behind you. |  |  | NEW ×2, TRANSITION |
| 3.4 | `beret` | You run out to the door. Rock has gone, and the suit bag with him. On the bench there is only his beret. |  | Corrés a la puerta. Roca no está, ni la funda.<br>En el banco queda la boina. | NEW ×2, KEY, MOTIF |
| 3.4a | `seat` | The plane home, at night. The seat next to yours is empty, and the beret is on it. |  | Volvés solo. La boina viaja en su asiento. | NEW ×2, TRANSITION |
| 3.4b | `bus` | The bus of the first night, in the rain. You are the only passenger, with the beret on your knees. |  | El mismo colectivo de la primera noche. | NEW ×2, TRANSITION |
| 4.1 | `home` | The street of the first night, with the same rain. You, with the beret in your hand. |  | De vuelta al barrio. | REUSE chapter 1, 1.3a (+ the beret) ×2 |
| 4.1a | `door` | The entrance of the club, just as on the first night, but dark. The door isn’t quite closed, and a line of light comes out. |  | El club está a oscuras. La puerta, no del todo cerrada. | REUSE chapter 1, 1.3b (light) ×2, TRANSITION |
| 4.1b | `glass` | Your face against the window again. This time you don’t smile: chairs on the tables, and one lamp at the back. |  |  | REUSE chapter 1, 1.3c (face, light) ×2, TRANSITION |
| 4.1c | `steps` | Your hand pushes the door. On the floor, somebody’s wet footprints go in ahead of you. |  | Alguien entró antes que vos, y venía mojado. | NEW ×2, TRANSITION |
| 4.2 | `bag` | The club, one lamp. The suit bag, open and empty, still dripping. |  | La funda está abierta. Y vacía. | NEW, MOTIF |
| 4.2a | `wipes` | The photo, with the shine still over the face. Two hands in black sleeves: one holds the frame, and the other wipes the glass with a white cloth. |  | Alguien limpia el vidrio de la foto. | NEW ×2, MOTIF |
| 4.3 | `portrait` | The whole width: the photo, without the shine. Shark, very young, with the cup, a little tired. |  | Sin el reflejo, por fin se le ve la cara.<br>Ganó con tres. Y no festeja. | NEW, KEY, MOTIF |
| 4.3a | `shuffle` | In the glass of the photo, over the cup, two hands are shuffling under the lamp. You turn round. |  | En el vidrio, dos manos mezclan un mazo. | NEW ×2, TRANSITION |
| 5.1 | `sit` | A whole page: Rock in that suit, white hair combed back, at the table of the first night. The empty chair is yours. |  | **Rock:** Sentate. | NEW, KEY |

The champion who walks out is never given a face before 4.3, so the box never shows one for him: what he said is told by the narrator.

## Chapter 6: Otro cuatro

39 drawings, 10 of them transitions.

He believes the last bluff for a good reason. One hand before, with exactly the same face, you did have the ancho.

### The club at dawn (0.1 to 6.1a)

- **Hour and light:** from deep night to sunrise. The lamp over the table gets weaker as the window turns grey, then pink, then gold. At the laugh, the first ray of sun crosses the whole room.
- **The street outside:** as in chapter 1, first in the rain, and then shining and still, with the sky open over the roofs.
- **Rock’s table:** two rows of matches in squares, each ending under something: his under the thermos, yours under your elbow. The deck, two mates, the cold thermos, an empty plate with crumbs, the beret on one corner, and beside it, face up, the lucky four of cups with its bent corner. The three old cards stay in your pocket until 5.1.
- **The rest of the room:** chairs still upside down on the other tables. The suit bag on the rack, dry now. The old photo on the right-hand wall, and next to it a nail with nothing on it.
- **Rock:** in the suit, a little less perfect as the night goes on. First the tie is loose, then a lock of white hair falls on his forehead.
- **You:** the black sweater, with the sleeves rolled up and shadows under your eyes.
- **Behind the bar:** the pupil, Quarry, Notary and Pilgrim, squeezed together with only their eyes and hats above the zinc. Broken pieces of a cup on the floor.
- **How we see it:** 0.1 and 0.2 from the pavement opposite. 1.1 from the side, both of you in profile, with the window between you. 1.2 and 2.4 straight from the front, at exactly the same distance: you from the waist up, your cards against your chest, nothing behind. 1.3, 3.1 and 3.2 from your chair. 1.4, 1.4a, 2.1 and 3.4 from above the felt. 2.2 and 2.3 very near your face. 4.1 very near the moustache. 4.2 from the side again, with the sun coming in. 4.2a from behind the bar, between two hats. 4.3 from the table. 4.3a from above.
- **The old cards (5.1 to 5.4):** from Rock’s side of the table, so that we see them as he does. The string is thin and grey, with a knot that has gone hard, and it holds the last match against the top card. Behind him, out of focus, Pilgrim has a hand over her mouth.
- **Lighting the gas (5.5 to 5.9):** at the ring behind the bar, under the hatch, where it has been since chapter 1. The order never changes: he strikes the match, opens the gas, the ring catches, the kettle goes on top, the hot water goes into the mate. The match is orange and the gas is blue, so nobody takes one flame for the other. The sun is already in the room, but it doesn’t reach that corner, so the flames light his face and hands.
- **How we see the gas:** 5.5 from your chair. 5.5a from the table, with his back in the middle. 5.6 very near, the match in front and his eyes behind it. 5.7 from just above the ring, the same view in the three slices, only his hands. 5.8 from the side, level with the flame, so that we see the ring, the fire and the kettle one above the other. 5.9 from your side of the bar, the mate coming towards us.
- **The jacket and the camera (5.9a to 6.1a):** 5.9a from the photo’s place on the wall, looking at him, with the pin near us. 6.1 from behind you: the whole name across your back, the jacket down to your knees, and your face turned to read it over your shoulder. Rock faces us in his shirt and braces, settling the collar. 6.1a from behind the camera, a wooden one on three legs with a black cloth, and the barman’s legs coming out of it.

### The club, another night (6.2 to 6.5)

- **Hour and light:** a winter night with the same rain as the first one. Every lamp is on, and the room is warm and full.
- **The wall:** the old photo, and on the nail next to it the new one, in a light wooden frame a little crooked. Everybody is laughing and half of them are blurred. You are in the middle with the jacket on. The lucky four hangs from the corner by a thread.
- **The door:** Shark, without his suit jacket, in a wet raincoat, with his hair stuck to his forehead and the rain behind him. His hands are empty.
- **Rock’s table:** He is back in his cardigan and his beret. The table is joined to two others, with mates, a cake, squares of matches, glasses and two decks.
- **The empty chair (6.4):** the one without scratches, pushed out from under the table by Rock’s shoe. Around it, only black and cream tiles and its shadow.
- **Where everyone is in 6.5:** Rock in the middle, dealing. Pilgrim on his right, dragging her chair next to his. Then Notary with her pad, Quarry backwards on her chair, the pupil with a sandwich, and Shark with a mate he doesn’t know how to hold. You are in front of Rock, and the six regulars stand behind with chairs over their heads.
- **How we see it:** 6.2 from very near the wall. 6.2a the same, with the door in the glass. 6.3 from the table, with Rock’s shoulder in front. 6.4 from the floor. 6.4a from the floor, a little nearer. 6.5 from the street: the lit window fills the page, with rain on the glass, the painted ancho over the door and the cat on the ledge.

### What happens in each drawing

| Drawing | What we see | Words | Tags |
| --- | --- | --- | --- |
| 0.1 | The club from the street, deep in the night. It rains, and one window is lit. |  | NEW, TRANSITION |
| 0.2 | The same view. The rain has stopped, the sky turns pink, and the window is still lit. |  | REUSE 0.1 (light), TRANSITION |
| 1.1 | It is getting light. The two of you are still at it, among squares of matches, with the beret and the lucky four beside you. |  | NEW ×2, KEY |
| 1.2 | You, sitting, without moving a muscle. | Truco. | NEW ×2, KEY, GAMEPLAY |
| 1.3 | Rock studies your lip. Nothing. | Quiero. | REUSE chapter 5, 5.1 (face), GAMEPLAY |
| 1.4 | You had it: the ancho of swords. He nods, just a little. |  | NEW, KEY, GAMEPLAY |
| 1.4a | Rock’s hands gather the cards, the ancho the last of them. He shuffles, and three cards slide across the table again. |  | NEW, TRANSITION |
| 2.1 | The next hand. Your cards: the five of cups, and the fours of swords and of coins. |  | REUSE chapter 1, 4.1 (+ another four), GAMEPLAY, MOTIF |
| 2.2 | Your teeth go to your lip. |  | REUSE chapter 1, 4.2 (clothes) ×2, KEY, MOTIF |
| 2.3 | They stop. You put on Rock’s own face, eyebrow and all. |  | NEW ×2, KEY |
| 2.4 | Exactly the drawing of 1.2, at the same size. | Truco. | REUSE 1.2 (same), KEY, GAMEPLAY |
| 3.1 | In three slices: Rock looks at your lip, at your hands, and remembers the ancho of 1.4. |  | NEW, KEY |
| 3.2 | His hand stops in the air. You see it. |  | REUSE chapter 3, 2.2 (clothes), KEY, MOTIF |
| 3.3 | He puts his cards down. | No quiero. | REUSE chapter 1, 5.2 (clothes), GAMEPLAY |
| 3.4 | The whole width: you turn your card over. A four. |  | NEW, KEY, GAMEPLAY, MOTIF |
| 4.1 | His moustache trembles. |  | REUSE chapter 1, 5.4 (clothes) |
| 4.2 | Half a page: Rock laughs, and this time you laugh with him. | ¡Ja, ja, ja! | NEW ×2, KEY |
| 4.2a | Something breaks behind the bar. Still laughing, the two of you turn your heads. |  | NEW ×2, TRANSITION |
| 4.3 | Behind the bar, everyone who was spying: the pupil, Quarry, Notary and Pilgrim. | ¿Otra vez? | NEW ×2 |
| 4.3a | They come out one by one and stand around the table. You stop laughing, and put your hand in your pocket. |  | NEW ×2, TRANSITION |
| 5.1 | You put the three old cards in front of him, still tied and face down, with the match on top. He stops laughing. |  | NEW ×2, MOTIF |
| 5.2 | He undoes the string, and the match rolls to one side. He turns over his own cards: ancho of swords, ancho of clubs, seven of swords. |  | NEW, KEY, GAMEPLAY, MOTIF |
| 5.3 | He looks at them for a while. | Ganaba… y me lo perdí. | NEW, KEY |
| 5.4 | He leaves the three cards there, and puts your four in his pocket. The match is still on the felt. |  | NEW, KEY, MOTIF |
| 5.5 | He picks up the match and holds it between two fingers. With the other hand he turns the thermos upside down over his mate: one drop. |  | NEW, KEY, MOTIF |
| 5.5a | He walks round behind the bar with the match and the matchbox, and everyone makes way. We see his back, with IGNITRO across it. In front of him are the gas ring and its kettle. |  | NEW ×2, TRANSITION |
| 5.6 | Very near: he strikes the match on the side of the matchbox. It bursts into flame and lights his face from below. |  | NEW, KEY, MOTIF |
| 5.7 | In three slices. His left hand turns the brass knob of the gas. His right hand brings the burning match to the ring. The gas catches, and a circle of blue flames runs all the way round. |  | NEW, KEY |
| 5.8 | He sets the kettle on the blue flames. The match, blown out and black, smokes between his fingers. Steam is starting to come out of the spout. |  | NEW, KEY |
| 5.9 | He pours the hot water from the kettle into the mate and hands it to you across the bar. Behind him, the ring is still burning. |  | NEW ×2, KEY |
| 5.9a | While you drink, he goes to the old photo and looks at it for a long while. That was his best student, he says, and not even he made him want to play again. Then he looks at you, and starts to take off the jacket. |  | NEW, TRANSITION |
| 6.1 | He hangs his champion’s jacket on your shoulders. The sleeves cover your hands, and IGNITRO covers your whole back. | Te queda grande. | NEW ×2, MOTIF |
| 6.1a | Everyone squeezes in around you and that jacket, in front of an old camera. The flash fills half the drawing with white. |  | NEW ×2, TRANSITION |
| 6.2 | On the wall, a new photo next to the old one, with everybody laughing. From its frame hangs the lucky four. |  | NEW ×2, MOTIF |
| 6.2a | Another night, with rain on the window. In the glass of the new photo, the door of the club opens. |  | NEW, TRANSITION |
| 6.3 | At the door, wet from the rain, Shark. He and Rock, student and teacher, look at each other after fifteen years. |  | NEW |
| 6.4 | Rock’s foot pushes out a chair. Only the foot and the empty chair, with a lot of floor around them. The next tap waits one second. |  | NEW, KEY |
| 6.4a | Shark’s wet hand takes the back of that chair. |  | NEW, TRANSITION |
| 6.5 | A whole page, from the street, through the lit window: everyone brings a chair to one table. The nearest is Pilgrim’s, next to Rock. He deals, and he is looking at you. |  | NEW ×2, KEY |

## Cards and rules, checked

Everything below was checked against the game’s rulebook. The number of each rule is in brackets.

- **Rock’s hand couldn’t lose.** It was played against every hand a rival can have, with the cards in every order: 279,720 cases, and it always wins. The two anchos are the two highest cards, so they win two rounds. There is no flor (1.6). With 3 points, Shark couldn’t reach 30 with the envido either.
- **Whoever leaves, loses.** The rulebook calls it a win by abandonment (0.3).
- **The cards face down.** Laid in the play area, they would give the hand up (8.1). So Rock leaves them outside it, in the final and in chapter 3, and in chapter 3 he can still answer the truco the next morning.
- **Turning cards over.** Nobody may turn a rival’s (9.8), which is why Shark and you never look. Rock turns his own.
- **Showing the four.** A player may show their cards to the whole table (9.7).
- **When you sing truco.** Rock has already played his first card, and it is your turn. You sing before playing (13.2), so all your cards are still in your hand. It is the same in both bluffs.
- **A five and two fours** is among the worst hands there are: the fours are the lowest cards, and the fives come next (Annex A).
- **No quiero** to a truco is worth one point (12.2): 29-1.
- **29-0 in three hands.** Twice, envido, envido and real envido (7) and vale cuatro (4): 22. Then envido and real envido (5) and truco (2): 29.

## Props to keep the same

Each one gets a reference sheet before the drawings start.

| Prop | What never changes | Its journey |
| --- | --- | --- |
| The old photo | Dark frame, young Shark from the waist up in the vest, cup in hand; under it, 29-3 | Behind a shine in chapters 1 and 4, clear in 5, next to the new one in 6 |
| The suit | Black, wine tie, IGNITRO in matches across the back of the jacket, and the pin of the matchsticks | On the two hands of the final, on Rock from chapter 5, on you at the end |
| The suit bag | Long, grey, with a zip | On the bus, on the bench all night with you, on the plane, gone from the bench, empty at the club |
| The lucky four | Four of cups, one corner bent | Your hand, the pupil’s pocket, yours, the new photo’s frame |
| The last four | Four of coins, new. The four of cups isn’t in the deck any more, and lies on the table in plain sight | Your hand, Rock’s pocket |
| The three old cards | Older back than the club’s deck, tied with a string that also holds the last match | Rock, Shark, you, Rock |
| The last match | An ordinary one, like all the rest: pale wood and a red head. Not lit until 5.6 of chapter 6, black after it | On the felt of the final, with the three cards in Shark’s pocket, in your hand, and in Rock’s, who lights the gas with it |
| The beret |  | On Rock, on the bench, in your hand, on the table, on Rock again |
| The matches | Pale wood and a red head, in squares of five. The matchbox is the same one everywhere | On every table; on the map of chapter 3; as long as an arm on the board of the final |

## Production

| Part | Drawings | NEW | REUSE | Files still to make |
| --- | --- | --- | --- | --- |
| Chapter 1 | 32 | done for Rookie | | 19, Novice’s |
| Chapter 2 | 27 | 19, and 8 done for Rookie | | 19, and 15 of Novice’s |
| Chapter 3 | 37 | done for Rookie | | 22, Novice’s |
| Chapter 4 | 26 | done for Rookie | | 18, Novice’s |
| Chapter 5 | 28 | done for Rookie | | 12, Novice’s |
| Chapter 6 | 39 | done for Rookie | | 15, Novice’s |
| Three interludes | 12 | 9 | 3 | 21 |
| Total | 201 | 28 | 3 | 141 |

- **Files** counts Rookie’s and Novice’s versions apart. The second is made by editing the first: the same picture with the other avatar in it.
- **Clothes** don’t multiply anything: each chapter is seen at one point of the story, so you wear one outfit in it.
- **Languages** don’t either: the words are put over the drawings by the app, and what is drawn is only numbers.
- **REUSE** says what changes. 15 change only a face, the clothes or the light, 9 need another layer (marked +), and 1 is the same file.
- **KEY** is essential to the story, and **MOTIF** has to look the same each time.
- **GAMEPLAY** shows cards, a call or a score. It is drawn, not taken from the player’s own match, so chapter 6 never shows a score.
- **TRANSITION** joins two scenes: a journey, an entrance, or time going by. **OPTIONAL** is an interlude, seen after its league is won: nothing in the main story needs it.

The app’s “Cómo jugar” is where a player from abroad learns the calls. The empanadas also explain themselves: Notary writes 2, and then + 3.

## Notes for translating

Calls, card names and nicknames stay in Spanish in every language.

| Line | What it has to keep |
| --- | --- |
| Rumbo al Provincial | The name of a league, not of a place: “to the Provincial” |
| Sentate. | An order from someone who says little. Short, and not polite |
| Dudó. | One word, whispered: “He hesitated”. In chapter 1, “Como todos.” is just as short: “Like all the others” |
| Me pica. | Only an itch, so nothing clever: it is true |
| Una picazón pica siempre. | “An itch never stops itching.” It is the rule of the chapter, so it has to be short and plain |
| Rápida, clásica | How long a match is, to 15 or to 30, as people say it: “quick” and “classic”. Never “a quince” or “a treinta” |
| ¡ENVIDO! / Real envido. | They are worth two and three, so five empanadas arrive. The drawing shows the five |
| Estoy a dieta. | A lie to hide that he was kind |
| Ese sí que sabe. | “Now he can play”: the barman praises Shark in front of Rock |
| El tres soy yo. | He means the 3 on the plate: “I’m the three” |
| Así no tiene gracia. | Bored, not cruel: “There’s no fun in this” |
| Le faltaba un tanto. | One point short of winning. It must be exact |
| Ganaba… y me lo perdí. | He was winning, and he missed out on it. Not “I lost” |
| Te queda grande. | The jacket is too big, and so is the title. He is teasing, so keep words that fit both |
| Barracuda | A nickname, like her brother’s: Shark is a shark. Both stay in Spanish |
