/**
 * Chapter 5 of the story, "29 a 3", shot by shot (docs/story-script.md): the last opener of the
 * World, the final of years ago that Rock left, the run after him and the way back to the club.
 * It is written like `opening.ts`. It is seen once, between the champion's series and the last
 * match. No picture shows the face of the man who walks out before the last one, and the old photo
 * is of who stayed.
 */
import type { Shot } from "./comics";

export const TRUTH: Shot[] = [
  {
    id: "stands",
    says: [null],
    music: "silence",
    enter: "dark",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.5, z: 1.5 }],
    slow: 7,
  },
  { id: "card", says: [null], enter: "flash", shake: true, tall: [0.55, 0.3], slow: 4 },
  { id: "smile", says: ["shark", null], music: "master", enter: "fade", tall: [0.5, 0.5] },
  {
    id: "emptied",
    says: [null],
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ x: 0.5, y: 0.65, z: 1.6 }, { z: 1 }],
    slow: 8,
  },
  {
    id: "plate",
    says: ["shark", "shark", "shark"],
    enter: "push",
    tall: [0.75, 0.35],
    slow: 5,
  },
  { id: "sepia", enter: "wipe", tall: [0, 1], slow: 4, hold: 4500 },
  {
    id: "board",
    says: [null],
    music: "before",
    enter: "dark",
    tall: [0.5, 0.6],
    wide: [{ x: 0.6, y: 0.3, z: 1.8 }, { z: 1 }],
    slow: 8,
  },
  { id: "sweat", says: [null, null], enter: "fade", tall: [0.5, 0.5] },
  { id: "leaves", says: [null, null], enter: "fade", tall: [0.5, 0.55] },
  {
    id: "walkout",
    says: [null],
    enter: "fade",
    tall: [0.15, 0.6],
    wide: [{ z: 1 }, { x: 0.5, y: 0.4, z: 1.5 }],
    slow: 8,
  },
  { id: "judge", says: [null, null], enter: "push", tall: [0.45, 0.55], slow: 5 },
  { id: "years", says: [null, "shark"], enter: "fade", tall: [0.2, 0.75], slow: 6 },
  { id: "string", says: ["shark", null], music: "master", enter: "iris", tall: [0.5, 0.5] },
  { id: "given", says: ["shark", "shark"], enter: "fade", tall: [0.6, 0.35], slow: 6 },
  { id: "remember", says: [null, null], enter: "flash", tall: [0, 1], slow: 5 },
  { id: "run", music: "match", enter: "wipe", tall: [0.85, 0.5], slow: 2.5, hold: 2500 },
  { id: "beret", says: [null, null], music: "silence", enter: "dark", tall: [0.1, 0.7] },
  { id: "seat", says: [null], music: "flight", enter: "dark", tall: [0.1, 0.5], slow: 7 },
  { id: "bus", says: [null], enter: "wipe", tall: [0.5, 0.75], slow: 6 },
  { id: "home", says: [null], music: "drizzle", rain: true, enter: "dark", tall: [0.45, 0.55] },
  { id: "door", says: [null], enter: "fade", tall: [0.1, 0.6], slow: 6 },
  { id: "glass", enter: "fade", tall: [0.45, 0.45], slow: 4, hold: 3500 },
  { id: "steps", says: [null], music: "rock", enter: "push", tall: [0.55, 0.7], slow: 5 },
  { id: "bag", says: [null], enter: "fade", tall: [0.75, 0.65], slow: 5 },
  // It ends on the view where the next one starts, so that the glare goes with the cloth.
  {
    id: "wipes",
    says: [null],
    music: "master",
    enter: "dark",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.3, z: 1.6 }],
    slow: 5,
  },
  {
    id: "portrait",
    says: [null, null],
    music: "master",
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ x: 0.5, y: 0.3, z: 1.6 }, { z: 1 }],
    slow: 9,
  },
  { id: "shuffle", says: [null], enter: "fade", tall: [0.2, 0.7], slow: 5 },
  {
    id: "sit",
    says: ["rock"],
    music: "rock",
    enter: "iris",
    tall: [0.5, 0.5],
    wide: [{ z: 1.3 }, { z: 1 }],
    slow: 8,
  },
];
