/**
 * Chapter 1 of the story, "Un cuatro", until the first partido against Roca, shot by shot
 * (docs/story-script.md). It goes on in `teacher.ts`. A comic's pictures are in
 * static/comics/<comic>. What the box says is `truco.comic.<comic>.<shot>.<n>`, and `says` tells
 * who says each line. Only the cantos, the laugh and the score are over the picture.
 */
import type { Shot } from "./comics";

export const OPENING: Shot[] = [
  {
    id: "arrives",
    says: [null, null],
    music: "lluvia",
    rain: true,
    enter: "dark",
    tall: [0.35, 0.6],
  },
  { id: "bus", says: [null], enter: "fade", tall: [0.9, 0.05] },
  { id: "room", says: [null], enter: "dark", tall: [0.5, 0.5] },
  {
    id: "shuffles",
    says: [null, null],
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.6, z: 1.15 }],
  },
  {
    id: "light",
    says: [null, null],
    enter: "wipe",
    // First the only light in the street, and then who runs to it.
    wide: [{ x: 0.88, y: 0.3, z: 2.1 }, { z: 1 }],
    tall: [1, 0.72],
  },
  { id: "entrance", says: [null], enter: "fade", tall: [0, 0.75] },
  { id: "window", says: [null], enter: "fade", tall: [0.55, 0.55] },
  {
    id: "club",
    says: [null, null],
    music: "club",
    enter: "iris",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.2, z: 1.45 }],
    slow: 7,
  },
  {
    id: "warned",
    says: ["novata", "novata"],
    enter: "push",
    tall: [0.55, 0.05],
  },
  {
    // Everyone else is out of the picture: only now is it clear how alone he is.
    id: "alone",
    says: [null, null],
    music: "roca",
    enter: "dark",
    tall: [0.55, 0.55],
    wide: [{ x: 0.52, y: 0.1, z: 1.7 }, { z: 1 }],
    slow: 7,
  },
  { id: "deals", says: [null, "roca"], enter: "fade", tall: [0.5, 0.5] },
  {
    id: "accepts",
    says: [null, null],
    music: "partido",
    enter: "push",
    tall: [0.1, 0.55],
    words: [{ text: "accepts", as: "speech", x: 50, y: 22.3, width: 34, size: 11.5 }],
  },
  {
    id: "loses",
    says: [null, null],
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
    says: ["roca", null],
    enter: "fade",
    tall: [0.4, 1],
  },
  { id: "cards", says: [null, null], enter: "push", tall: [0.5, 0.5] },
  {
    id: "lip",
    says: [null, null],
    music: "silencio",
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.45, z: 1.3 }],
  },
  {
    id: "truco",
    says: [null],
    enter: "flash",
    tall: [0.95, 0.95],
    words: [{ text: "truco", as: "shout", x: 76.3, y: 17, width: 30, size: 10.5 }],
  },
  {
    id: "folds",
    says: [null, "roca", null],
    enter: "fade",
    tall: [0.6, 0.35],
  },
  {
    id: "four",
    says: [null, null],
    enter: "push",
    tall: [0.45, 0.45],
    wide: [{ z: 1 }, { x: 0.5, y: 0.75, z: 1.35 }],
  },
  {
    id: "trembles",
    hold: 3400,
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.9, z: 1.2 }],
    shake: true,
  },
  {
    id: "laughs",
    says: [null],
    music: "risa",
    enter: "flash",
    tall: [0.1, 0.1],
    words: [{ text: "laughs", as: "speech", x: 36.2, y: 32.5, width: 23, size: 6.8 }],
  },
  {
    id: "ring",
    says: [null],
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ x: 0.5, y: 0.45, z: 1.8 }, { z: 1 }],
  },
  {
    id: "again",
    says: ["roca", "roca"],
    enter: "fade",
    tall: [0.55, 0.95],
  },
];
