# Novata's story: how it looks

The comics of [Novata's story](novata-story.md) are for people of 13 to 18, and they look like what she feels.
Nothing of it is in the app.
A first test, with drawings of Novato's comics and pieces of the first songs, is in [Novata's six looks](https://claude.ai/artifact/ArY3LDa826TySL3zgLPiVs), a private page of Franco's.
Its code is a guide and not the app's.

## The idea

**Novato's comics show what happens. Novata's show how it feels.**

- Each drawing is made clean, once, and **a filter over it** is the feeling.
  The same drawing can be calm, and come back broken.
- The filter **has a strength,** from the plain drawing to everything.
  It goes up when she hides something, and drops all at once when she tells the truth.
- It **listens to the song:** the volume moves the dark, the ink or the cracks.
- The box under the drawing never has a filter.
  What people say is always easy to read, and what she feels is over it.

**The plain drawing is the strongest effect of all.** Each chapter has one moment, and only one, with no filter.

## One look for each chapter

| Chapter | The feeling | What the filter does | What the music moves | The plain moment |
| --- | --- | --- | --- | --- |
| 1. La silla | She says that she's fine | Black and white, scratched like old film. Only the light of the lamps keeps its colour | The dark round the edges closes in | "No es una seña. Es mi cara." |
| 2. La primera noche afuera | Fear, and some wonder | The picture melts, has a second sky underneath, and leaves a trail | How much it melts | The silence after 2:23 |
| 3. Río arriba | Joy, before she notices | Three inks badly printed on cheap paper, that don't line up | The size of the dots | "Entonces ayer fue domingo." |
| 4. La carta | Shame, and then relief | Rubbed-out pencil, drawn again and again | Colour comes back round her as she sings | "No estoy bien." |
| 5. Domingo | Love and anger at once | Two pictures in one, a warm one and a cold one, cut in strips that don't fit | How far apart the strips are | "¿Y por qué no volviste?" |
| 6. La silla, otra vez | Calm that has everything in it | Pieces of the other five, side by side, that open one by one | How fast they open | From "y salgo" to the end |

- **Somebody else's feeling comes in with their own look.** Cantera tears the paper, in red.
  Camalote leaves an echo of himself a little behind, as his music does.
- **The lyrics are part of the drawing.** In each chapter they have a letter of their own: narrow and hard, upside down in the water, crooked, small in pencil, cut in half, and at last simple.

## How they are drawn

- **Novata is seventeen here, and looks it.** In Novato's comics she looks like a child of eight, with bunches, a pompom and big round eyes.
  Here she is taller and thinner, her hair is loose and badly cut by herself, and the same pink hat is old and has lost its pompom.
  She has to be recognised at once, and to have grown.
- **Cantera is sixteen and Camalote is seventeen,** with the same change.
- **Faces do less.** Eyes that look away, a mouth that nearly says something.
  No open mouths of surprise, drops of sweat or stars.
- **Hands, backs and empty places** tell as much as faces.
- **Angles that aren't comfortable:** too near, from too far, with the head cut off by the edge.
- **A drawing can be almost empty.**
- The people round them keep the style of the app.

## What mature means

- **Nobody is all right and nobody is the villain.** People who love each other say things that they can't take back.
- **Nothing is explained,** and not everything is mended.
- **The jokes stay,** because she hides behind them.
  They are dry, and they come at the wrong moment.
- **It isn't darker for its own sake.** There is no blood, sex, drugs or alcohol, and nobody is hurt on purpose.
- **The island can't be mistaken for somebody who wants to die.** When she swims, we see her face, she is swimming well, and she is enjoying it.
  Her hat on the sand is never a drawing of its own without her in it.
- **The three are minors,** and nobody is ever drawn undressed or in a way that is about their body.

The app already says that it is for [13 and older](adr/2026-12-28-the-app-is-for-13-and-older.md), so nothing changes in the store.

## What it must not do

- **No flashes.** Nothing big blinks more than three times in one second, because it can cause seizures.
- **With reduced motion** the filter stays, and doesn't move.
- **Nothing that matters only in colour.** The red crane and the blue chair also have a shape of their own.
- **On an old phone** the filter becomes a still picture, and the story is the same.

## What the app needs

- A filter over the comic's picture, drawn by the phone's graphics chip.
  In the test the six are one small program (WebGL), with no video and no extra pictures, so they add almost nothing to the size of the app.
- For each drawing, which look it has and how strong it is.
- The volume of each song written down beforehand, so that nothing has to be measured while it plays.

How the comics draw it is a decision of architecture, and gets an ADR when it is built.
