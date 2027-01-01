# From the script to a picture

How to ask an image model (Google Flow, Gemini) for the drawings of [the story's script](story-script.md).
It comes from the first round of chapter 1: 32 pictures, made by pasting the script's rows one by one.

## What went wrong, and why

A row of the script leans on the rest of the document, and the model only sees the row.

| In the pictures | Why | Instead |
| --- | --- | --- |
| A stranger in the player's chair, an armchair, a hooded player | “You”, “the pupil” and “your chair” are defined somewhere else | The character's name and their reference picture, every time |
| The club was another room in each picture, and its regulars other people | The place is described once per chapter | One master picture of each place, attached to all the others |
| English captions, and signs with words | The words were in the row, so the model drew them | Leave the words out of the prompt. The app writes them |
| Wrong cards, invented ones, poker cards | “A five and two fours” says nothing about the deck | Blank or face-down cards, and the game's own put on afterwards |
| Wrong scores, with beans or chips | Models don't count | Clear felt where the row goes, and the matches put on afterwards |
| Wood tables | The felt was only in the text about the club | “Square table with green felt”, every time |
| A shadow man, a boxing ring | Comparisons and notes for the reader were drawn as things | Only what is seen |
| Hats, scarves and shoes that came and went | Clothes are listed once | A reference picture in the clothes of that chapter |

## The recipe

One prompt is one picture, and must make sense to somebody who has read nothing else.
Write sentences, not keywords, in this order:

1. **The action:** one thing happening, in one or two sentences, with who is on the left and on the right.
2. **The characters:** only their names, and nobody else by name. The prompt opens with what each attached picture is, in order (“1) the drawing style, 2) Novato, 3) Roca”), and says “copy each character exactly as they are in their picture, with a whole body in the pose of the scene”. Don't describe them: their picture does it, and the four drawings of chapter 2 asked for like this were the most faithful.
3. **The place:** the fixed text of the place, with where things are.
4. **The light:** the hour, and where it comes from.
5. **The camera:** from where, how near, and what is in front.
6. **The style:** the fixed text below, before the scene, and 16:9, one single picture.
7. **Clean surfaces:** “every sign, paper and wall is blank”.

- **Say what there is, not what there isn't:** “an empty chair”, not “nobody sits there”. Models tend to draw what is named.
- **Leave out** what other chapters do with an object, why someone feels something, and the tags of the table.
- **The words are under the picture,** in the dialog box, so the picture needs no room for them. Only a canto goes over it: ask for a plain zone there, and never for the balloon.
- **Keep the important part in the middle:** on a phone the sides are cut, and the camera goes across.
- **The style picture gives only the way of drawing:** say “not its people, its place or its light”, and use one of outdoors for the scenes outdoors.
- **A place needs its country and its time:** “a small country town” with hats and boots came out as the Wild West. Say what its houses, its street and its clothes are like.
- **Three moments in one picture** (6.3a) come out badly: ask for three pictures from the same angle, by editing the first.

## Our drawing style

Taken from chapter 1's finished pictures. It isn't painted: asking for “a painted graphic novel” pulls the model away from it.

> A clean 2D cartoon, like a frame of a modern animated TV series. Thick, smooth, even black outlines around every person and object, and thinner black lines for folds, wood grain and cracks. Flat areas of solid colour, with one darker tone of the same colour for shadow, cut with a hard edge, and small soft highlights. Simplified backgrounds with the same black outlines, in calmer, more muted colours than the characters, with light and glow as the only soft gradients.

- **With the main characters:** “Their faces do the acting, with clear, exaggerated expressions.”
- **With a crowd:** “Everybody else is an ordinary cartoon person with a simple face, round white eyes and small pupils, drawn with the same outlines and flat colours.”

## The order of work

1. **Reference pictures:** each character on a plain background, in the clothes of that chapter (`assets/avatars/<id>/portrait.svg`, exported as PNG); the regulars; each prop. Give each file a clear name. In Flow, `@` and the name puts it in the prompt.
2. **One master picture of each place**, wide, with the style right. Don't go on until it is good.
3. **The other drawings of that place**, with the master attached.
4. **REUSE drawings by editing** the first one: select the part, say only what changes, and “keep everything else exactly the same”.
   Download both: an edit takes the place of the original in the project.
5. **After many edits** the faces drift: start again from the reference pictures.
6. **Novata's version last:** edit the finished picture and change only the character.

What Flow can do is in [its help page](https://support.google.com/flow/answer/16729550), and it changes often. Google's own [advice on prompts](https://developers.googleblog.com/en/how-to-prompt-gemini-2-5-flash-image-generation-for-the-best-results/) says the same about sentences, about naming what there is and about drifting faces.

## Before a picture goes in the app

- 1376 × 768, as WebP, in `frontend/static/comics/<comic>/<shot>.webp`.
- The cards are the game's own (`assets/cards/`), and right for the drawing.
- The score is right: squares of four matches with a fifth across.
- No written words, except the numbers and the name IGNITRO that the script asks for.
- Everybody has their clothes for that chapter, two arms and the right colour of hands.
- The clock, the rain and the light agree with the pictures before and after.

## Still to draw: the clerk of the Nacional

Chapter 3's `desk` (0.2 in the script) shows the theatre's door until it has its own picture, `frontend/static/comics/country/desk.webp`.
Attach a finished picture of chapter 3 for the style, Novato with the cap and no scarf (`novato_provincial`), and Roca. Then take `picture` out of the shot in `country.ts`, set its camera, and write its `alt` again.

> The attached pictures are: 1) the drawing style, not its people, its place or its light, 2) Novato, 3) Roca. Copy each character exactly as they are in their picture, with a whole body in the pose of the scene.
> A clean 2D cartoon, like a frame of a modern animated TV series. Thick, smooth, even black outlines around every person and object, and thinner black lines for folds, wood grain and cracks. Flat areas of solid colour, with one darker tone of the same colour for shadow, cut with a hard edge, and small soft highlights. Simplified backgrounds with the same black outlines, in calmer, more muted colours than the characters, with light and glow as the only soft gradients. Their faces do the acting, with clear, exaggerated expressions.
> Novato stands on the left of a long wooden desk and points with an open hand at five piles of paper forms in a row on it, smiling and sure of himself. Behind the desk, on the right, sits a clerk: an ordinary cartoon man of about fifty, thin, with a grey waistcoat, a white shirt with sleeve garters and round white eyes with small pupils. His mouth is open, his eyebrows are high, and his pen is falling from his hand. Roca stands behind Novato with a long grey suit bag over his arm, calm, looking at the ceiling.
> The place is the entrance hall of a grand old theatre in Argentina in the middle of the twentieth century: marble columns, a red carpet, tall open doors to a dark street. Five rubber stamps and an ink pad are on the desk.
> It is night. Warm yellow light comes from globe lamps on the walls.
> Seen from the front of the desk, a little above it, with the three of them from the knees up and in the middle of the picture. 16:9, one single picture. Every sign, paper and wall is blank.
