/**
 * Chapter 2 of the story, "Rumbo al Provincial", shot by shot (docs/story-script.md): the road, the
 * sign-up, the day of quick matches where Rock teaches to see a doubt, and the finalists, who see
 * who the player came with. It is written like `opening.ts`.
 */
import type { Shot } from "./comics";

export const ROAD: Shot[] = [
  { id: "station", says: [null, "novice"], music: "journey", enter: "dark", tall: [1, 0.45] },
  // They play on the bus: the class goes here.
  {
    id: "suitcase",
    says: [null, null, null],
    teaches: "provincial",
    enter: "fade",
    tall: [0, 1],
    slow: 7,
  },
  { id: "reflection", says: [null, null], enter: "push", tall: [0.3, 0.85] },
  {
    id: "town",
    says: [null],
    enter: "dark",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.2, z: 1.4 }],
    slow: 6,
  },
  { id: "queue", says: [null, "rock"], enter: "fade", tall: [0.15, 0.85], slow: 5 },
  { id: "asks", says: ["notary", "notary", "notary"], enter: "wipe", tall: [0.3, 0.3] },
  // On a phone, first the player, and then what they are looking at.
  {
    id: "tree",
    says: [null, null],
    enter: "fade",
    tall: [1, 0],
    wide: [{ z: 1 }, { x: 0, y: 0.3, z: 1.5 }],
    slow: 4,
  },
  { id: "blank", says: ["notary", "notary"], enter: "push", tall: [0.45, 0.45] },
  { id: "yard", says: [null, "rock"], music: "asado", enter: "iris", tall: [0.55, 0.05], slow: 6 },
  { id: "hesitates", says: [null, "rock"], enter: "push", tall: [0.95, 0.3], slow: 3 },
  // Its four panels are in the middle, where a phone sees them whole.
  { id: "tells", says: [null, null, null], enter: "fade", tall: [0.5, 0.5] },
  {
    id: "ancho",
    says: [null, null, "rock", null],
    music: "silence",
    enter: "flash",
    tall: [0.25, 0.8],
    slow: 6,
  },
  {
    id: "rivals",
    says: [null, null],
    music: "rock",
    enter: "iris",
    tall: [0, 1],
    wide: [{ x: 0.5, y: 0.7, z: 1.3 }, { z: 1 }],
    slow: 7,
  },
  { id: "again", says: ["notary"], enter: "push", tall: [0.4, 0.4] },
  { id: "proud", says: [null, null], enter: "flash", tall: [0.45, 0.65] },
  // On a phone, first the two of them, and then who they are looking at.
  {
    id: "beret",
    says: [null, null, "pilgrim"],
    music: "silence",
    enter: "fade",
    tall: [0.4, 0],
    slow: 5,
  },
  {
    id: "gone",
    says: [null, null],
    music: "master",
    enter: "dark",
    tall: [0.85, 0.4],
    wide: [{ z: 1 }, { x: 0.45, y: 0.75, z: 1.3 }],
    slow: 6,
  },
  { id: "bag", says: [null, null], enter: "fade", tall: [0.35, 0.5], slow: 5 },
  {
    id: "cardigan",
    hold: 6000,
    enter: "dark",
    tall: [0.45, 0.45],
    wide: [{ z: 1 }, { x: 0.45, y: 0.55, z: 1.3 }],
    slow: 6,
  },
  { id: "doorstep", says: ["rock", null], enter: "fade", tall: [0.35, 0.45], slow: 4 },
  // On a phone, first the bell, and then who stays at the door.
  {
    id: "bell",
    says: [null, "rock", null],
    music: "match",
    enter: "flash",
    tall: [0.8, 0],
    slow: 5,
  },
];
