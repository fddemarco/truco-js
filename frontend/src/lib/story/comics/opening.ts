/**
 * Chapter 1 of the story, "Un cuatro", shot by shot (docs/story-script.md). The pictures are in
 * static/comics/opening. Their balloons are drawn empty: the words go on top, from the messages
 * `truco.comic.opening.<text>`, so that they change with the language.
 */
import type { Shot } from "./comics";

export const OPENING: Shot[] = [
  {
    id: "arrives",
    enter: "dark",
    tall: [0.35, 0.6],
    words: [{ text: "arrives", as: "caption", x: 50, y: 91, width: 60, size: 5 }],
  },
  { id: "bus", enter: "fade", tall: [0.9, 0.05], hold: 3800 },
  { id: "room", enter: "dark", tall: [0.5, 0.5], hold: 3000 },
  {
    id: "shuffles",
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.6, z: 1.15 }],
  },
  {
    id: "light",
    enter: "wipe",
    // First the only light in the street, and then who runs to it.
    wide: [{ x: 0.88, y: 0.3, z: 2.1 }, { z: 1 }],
    tall: [1, 0.72],
    hold: 4600,
    words: [{ text: "light", as: "caption", x: 25, y: 91, width: 60, size: 5, tall: 62 }],
  },
  { id: "entrance", enter: "fade", tall: [0, 0.75], hold: 3800 },
  { id: "window", enter: "fade", tall: [0.55, 0.55], hold: 3000 },
  {
    id: "club",
    enter: "iris",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.2, z: 1.7 }],
    slow: 6,
  },
  {
    id: "warned",
    enter: "push",
    tall: [0.55, 0.05],
    words: [{ text: "warned", as: "speech", x: 19.7, y: 22, width: 28, size: 8 }],
  },
  { id: "deals", enter: "fade", tall: [0.5, 0.5], hold: 3600 },
  {
    id: "accepts",
    enter: "push",
    tall: [0.1, 0.55],
    words: [{ text: "accepts", as: "speech", x: 50, y: 22.3, width: 34, size: 11.5 }],
  },
  {
    id: "loses",
    enter: "halves",
    tall: [0, 1],
    wide: [{ z: 1 }, { z: 1 }],
    words: [
      { text: "loses", as: "caption", x: 14, y: 91, width: 20, size: 5.5 },
      { text: "loses_more", as: "caption", x: 63.7, y: 91, width: 20, size: 5.5, late: 1.6 },
    ],
  },
  {
    id: "sighs",
    enter: "fade",
    tall: [0.4, 1],
    words: [{ text: "always", as: "speech", x: 82.5, y: 33, width: 21, size: 9 }],
  },
  { id: "cards", enter: "push", tall: [0.5, 0.5] },
  {
    id: "lip",
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.45, z: 1.3 }],
    hold: 2600,
  },
  {
    id: "truco",
    enter: "flash",
    tall: [0.95, 0.95],
    words: [{ text: "truco", as: "shout", x: 76.3, y: 17, width: 30, size: 10.5 }],
  },
  {
    id: "folds",
    enter: "fade",
    tall: [0.6, 0.35],
    words: [{ text: "no", as: "speech", x: 29.7, y: 19.6, width: 20, size: 6 }],
  },
  { id: "four", enter: "push", tall: [0.45, 0.45], wide: [{ z: 1 }, { x: 0.5, y: 0.75, z: 1.35 }] },
  {
    id: "trembles",
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.9, z: 1.2 }],
    shake: true,
    hold: 2600,
  },
  {
    id: "laughs",
    enter: "flash",
    tall: [0.1, 0.1],
    words: [{ text: "laughs", as: "speech", x: 36.2, y: 32.5, width: 23, size: 6.8 }],
  },
  {
    id: "ring",
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ x: 0.5, y: 0.45, z: 1.8 }, { z: 1 }],
    hold: 4000,
  },
  {
    id: "again",
    enter: "fade",
    tall: [0.55, 0.95],
    words: [{ text: "again", as: "speech", x: 78.7, y: 21.8, width: 26, size: 7 }],
  },
  {
    id: "bluff",
    enter: "flash",
    tall: [1, 1],
    words: [{ text: "truco", as: "shout", x: 79.8, y: 67, width: 30, size: 11, tilt: -8 }],
  },
  {
    id: "points",
    enter: "push",
    tall: [0, 0.95],
    words: [{ text: "points", as: "speech", x: 51.4, y: 23, width: 21, size: 6.6 }],
  },
  { id: "hours", enter: "thirds", tall: [0.5, 0.5], wide: [{ z: 1 }, { z: 1 }], hold: 6200 },
  { id: "coat", enter: "dark", tall: [0, 0.85], slow: 5 },
  { id: "photo", enter: "fade", tall: [0, 0.8], slow: 5 },
  { id: "leaves", enter: "fade", tall: [0.45, 0.45], hold: 3400 },
  {
    id: "umbrella",
    enter: "wipe",
    tall: [0.85, 0.2],
    words: [{ text: "umbrella", as: "speech", x: 19.4, y: 23.4, width: 18, size: 5 }],
  },
  {
    id: "street",
    enter: "fade",
    tall: [0.6, 0.6],
    wide: [{ x: 0.6, y: 0.5, z: 1.3 }, { z: 1 }],
    slow: 6,
  },
];
