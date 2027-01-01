/**
 * Chapter 3 of the story, "Rumbo al Nacional", shot by shot (docs/story-script.md), in six comics.
 * The first is seen before the league: the player signs up against the five Flores. Each of the
 * others is the arrival at a Flor's region, seen before playing them: what Roca teaches there, the
 * table where it is tried, and who waits. It is written like `opening.ts`.
 */
import type { Shot } from "./comics";

export const COUNTRY: Shot[] = [
  {
    id: "theatre",
    says: [null, null],
    music: "partido",
    enter: "dark",
    tall: [0.1, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.65, z: 1.35 }],
    slow: 6,
  },
  // The clerk has no picture yet (docs/story-prompts.md): we are still at the door.
  {
    id: "desk",
    picture: "country/theatre",
    says: [null, null, null],
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [
      { x: 0.5, y: 0.6, z: 1.35 },
      { x: 0.5, y: 0.6, z: 1.9 },
    ],
    slow: 9,
  },
  {
    id: "rivals",
    says: [null, null, null],
    enter: "iris",
    tall: [0, 1],
    wide: [{ x: 0.5, y: 0.7, z: 1.3 }, { z: 1 }],
    slow: 7,
  },
  {
    id: "dare",
    picture: "country/rivals",
    says: [null, null, "roca"],
    enter: "fade",
    tall: [1, 0],
    wide: [
      { x: 1, y: 0.4, z: 1.5 },
      { x: 0, y: 0.4, z: 1.5 },
    ],
    slow: 9,
  },
  { id: "platform", says: [null, "roca"], music: "viaje", enter: "dark", tall: [0.9, 0.35] },
  {
    id: "train",
    says: [null],
    enter: "fade",
    tall: [0.2, 0.8],
    wide: [{ x: 0.7, y: 1, z: 1.5 }, { z: 1 }],
    slow: 7,
  },
  {
    id: "map",
    says: ["roca", "roca"],
    enter: "fade",
    tall: [0.1, 0.6],
    slow: 6,
  },
];

/** The pictures of the regions are in the chapter's folder. */
const drawn = (shots: Shot[]): Shot[] =>
  shots.map((shot) => ({ picture: `country/${shot.id}`, ...shot }));

export const MENDOZA: Shot[] = drawn([
  {
    id: "dawn",
    says: [null],
    music: "viaje",
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.3, z: 1.35 }],
    slow: 6,
  },
  {
    id: "mendoza",
    says: [null, null, "roca"],
    teaches: "nacional",
    asks: [1],
    music: "caminos",
    enter: "iris",
    tall: [0.9, 0.35],
    slow: 6,
  },
  {
    id: "chispa",
    picture: "country/rivals",
    says: [null, null],
    music: "partido",
    enter: "iris",
    tall: [0, 0],
    wide: [
      { x: 0, y: 0.45, z: 2.2 },
      { x: 0.04, y: 0.45, z: 2.8 },
    ],
    slow: 7,
  },
]);

export const TUCUMAN: Shot[] = drawn([
  { id: "truck", says: [null], music: "caminos", enter: "wipe", tall: [0, 0.45] },
  {
    id: "tucuman",
    says: [null, null],
    teaches: "nacional",
    asks: [2],
    enter: "fade",
    tall: [0.7, 0.3],
    slow: 5,
    words: [{ text: "whisper", as: "speech", x: 40.7, y: 53.1, width: 10, size: 3.6 }],
  },
  {
    id: "penumbra",
    picture: "country/rivals",
    says: [null, null],
    music: "partido",
    enter: "iris",
    tall: [0.13, 0.13],
    wide: [
      { x: 0.24, y: 0.45, z: 2.2 },
      { x: 0.28, y: 0.45, z: 2.8 },
    ],
    slow: 7,
  },
]);

export const CORDOBA: Shot[] = drawn([
  { id: "tiptoe", says: [null], music: "caminos", enter: "push", tall: [0.1, 0.9], slow: 5 },
  {
    id: "cordoba",
    says: [null, null, null],
    teaches: "nacional",
    asks: [0],
    enter: "fade",
    tall: [0.95, 0],
    slow: 6,
  },
  {
    id: "timbera",
    picture: "country/rivals",
    says: [null, null],
    music: "partido",
    enter: "iris",
    tall: [0.55, 0.55],
    wide: [
      { x: 0.54, y: 0.45, z: 2.2 },
      { x: 0.53, y: 0.45, z: 2.8 },
    ],
    slow: 7,
  },
]);

export const MARDEL: Shot[] = drawn([
  { id: "sea", says: [null], music: "caminos", enter: "wipe", tall: [0.1, 0.55] },
  {
    id: "wind",
    says: [null, "roca", null],
    teaches: "nacional",
    asks: [3],
    enter: "push",
    tall: [0.95, 0.1],
    slow: 6,
  },
  {
    id: "cometa",
    picture: "country/rivals",
    says: [null, null],
    music: "partido",
    enter: "iris",
    tall: [0.93, 0.93],
    wide: [
      { x: 0.8, y: 0.45, z: 2.2 },
      { x: 0.76, y: 0.45, z: 2.8 },
    ],
    slow: 7,
  },
]);

export const USHUAIA: Shot[] = drawn([
  { id: "south", says: [null], music: "nieve", enter: "thirds", tall: [0, 1], slow: 6 },
  { id: "snow", says: [null], enter: "dark", tall: [1, 0.3], slow: 6 },
  {
    id: "window",
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.45, z: 1.5 }],
    slow: 5,
    hold: 4500,
  },
  { id: "bar", says: [null, null, null], enter: "dark", tall: [0.15, 0.75], slow: 7 },
  { id: "still", says: [null], music: "silencio", enter: "push", tall: [0.2, 0.75] },
  {
    id: "truco",
    says: [null],
    enter: "flash",
    tall: [0.35, 0.48],
    words: [{ text: "canto", as: "shout", x: 32, y: 15.4, width: 26, size: 8.5 }],
  },
  {
    id: "answer",
    says: [null, null],
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.6, z: 1.18 }],
    slow: 9,
  },
  { id: "facedown", says: [null, "roca"], enter: "fade", tall: [0.3, 0.7] },
  { id: "walks", says: [null], music: "roca", enter: "fade", tall: [0, 0.8], slow: 6 },
  {
    id: "doorway",
    says: [null, null],
    enter: "dark",
    tall: [0.5, 0.5],
    wide: [{ x: 0.5, y: 0.6, z: 1.5 }, { z: 1 }],
    slow: 8,
  },
  { id: "cup", says: [null, null], enter: "fade", tall: [0, 0.6], slow: 6 },
  {
    id: "lamp",
    enter: "dark",
    tall: [0.5, 0.85],
    wide: [{ z: 1 }, { x: 0.66, y: 0.7, z: 1.35 }],
    slow: 6,
    hold: 5000,
  },
  { id: "morning", says: [null], music: "maestro", enter: "dark", tall: [0, 0.55], slow: 6 },
  { id: "coffee", says: [null], enter: "fade", tall: [0.85, 0.45] },
  { id: "asks", says: ["roca", null], enter: "fade", tall: [0.7, 0.45] },
  {
    id: "quiero",
    says: [null],
    enter: "push",
    tall: [0.1, 0.8],
    words: [{ text: "accepts", as: "speech", x: 50.1, y: 15.4, width: 20, size: 7.5 }],
  },
  {
    id: "footprints",
    says: [null, "roca"],
    enter: "dark",
    tall: [0.5, 0.45],
    wide: [{ z: 1 }, { x: 0.5, y: 0.4, z: 1.3 }],
    slow: 8,
  },
  {
    id: "barracuda",
    picture: "country/rivals",
    says: [null, null],
    music: "partido",
    enter: "iris",
    tall: [1, 1],
    wide: [
      { x: 1, y: 0.19, z: 2.2 },
      { x: 1.0, y: 0.24, z: 2.8 },
    ],
    slow: 7,
  },
]);
