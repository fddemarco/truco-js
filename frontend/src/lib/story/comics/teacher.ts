/**
 * Chapter 1 of the story, "Un cuatro", after the match against Rock: he deals the last hand, and
 * becomes a teacher. It is written like `opening.ts`, where the chapter starts.
 */
import type { Shot } from "./comics";

export const TEACHER: Shot[] = [
  {
    id: "bluff",
    says: [null],
    music: "laughter",
    enter: "flash",
    tall: [1, 1],
    words: [{ text: "truco", as: "shout", x: 79.8, y: 67, width: 30, size: 11, tilt: -8 }],
  },
  {
    id: "points",
    says: ["rock", null, "rock"],
    enter: "push",
    tall: [0, 0.95],
  },
  {
    id: "hours",
    says: [null, null],
    enter: "thirds",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { z: 1 }],
  },
  { id: "coat", says: [null, null], music: "master", enter: "dark", tall: [0, 0.85], slow: 5 },
  { id: "photo", says: [null, null], enter: "fade", tall: [0, 0.8], slow: 5 },
  { id: "leaves", says: ["rock"], music: "master", rain: true, enter: "fade", tall: [0.45, 0.45] },
  {
    id: "umbrella",
    says: ["novice", "novice"],
    enter: "wipe",
    tall: [0.85, 0.2],
  },
  {
    id: "street",
    says: [null, null],
    enter: "fade",
    tall: [0.6, 0.6],
    wide: [{ x: 0.6, y: 0.5, z: 1.3 }, { z: 1 }],
    slow: 6,
  },
  {
    // The picture of the first night, at the end: now he waits for somebody.
    id: "waits",
    picture: "opening/alone",
    says: [null, "rock"],
    voice: "/audio/victory/rock-patience.ogg",
    music: "rock",
    enter: "dark",
    tall: [0.55, 0.55],
    wide: [{ z: 1 }, { x: 0.52, y: 0.12, z: 1.5 }],
    slow: 9,
  },
];
