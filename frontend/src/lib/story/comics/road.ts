/**
 * Chapter 2 of the story, "Rumbo al Provincial", shot by shot (docs/story-script.md): the road, the
 * table under the ombú where Roca teaches to see a doubt, and the town of the league. It is written
 * like `opening.ts`.
 */
import type { Shot } from "./comics";

export const ROAD: Shot[] = [
  { id: "station", says: [null, "novata"], music: "viaje", enter: "dark", tall: [1, 0.45] },
  {
    id: "leaves",
    says: [null],
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ x: 0.5, y: 0.9, z: 1.4 }, { z: 1 }],
    slow: 6,
  },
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
  { id: "crossing", says: ["roca", null], enter: "dark", tall: [1, 0.4], slow: 5 },
  {
    id: "walk",
    says: ["roca"],
    enter: "fade",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.45, z: 1.25 }],
    slow: 6,
  },
  {
    id: "ombu",
    says: [null, null],
    music: "asado",
    enter: "iris",
    tall: [0.1, 0.5],
    wide: [{ x: 0.5, y: 0.75, z: 1.35 }, { z: 1 }],
    slow: 6,
  },
  { id: "bench", says: ["payador", "roca"], enter: "fade", tall: [0.9, 0.15] },
  { id: "hesitates", says: [null, "roca"], music: "silencio", enter: "push", tall: [0, 1] },
  {
    id: "caught",
    says: [null, null],
    music: "asado",
    enter: "flash",
    tall: [0.1, 0.6],
    words: [{ text: "quiero", as: "shout", x: 54.1, y: 17.2, width: 26, size: 8.5 }],
  },
  { id: "scratches", says: [null, null], enter: "push", tall: [0.35, 0.9], slow: 5 },
  { id: "ancho", says: [null, null], enter: "flash", tall: [0.4, 0.9] },
  { id: "itches", says: ["baqueano", "roca"], enter: "fade", tall: [0.35, 1] },
  {
    id: "cardigan",
    says: [null, null],
    music: "maestro",
    enter: "dark",
    tall: [0, 0.9],
    wide: [{ z: 1 }, { x: 0.65, y: 0.6, z: 1.3 }],
    slow: 7,
  },
  {
    id: "town",
    says: [null],
    music: "viaje",
    enter: "dark",
    tall: [0.5, 0.5],
    wide: [{ z: 1 }, { x: 0.5, y: 0.2, z: 1.4 }],
    slow: 6,
  },
  { id: "queue", says: [null], enter: "fade", tall: [0.15, 0.85], slow: 5 },
  { id: "stamp", says: ["escribana", null, null], music: "roca", enter: "push", tall: [0.1, 0.35] },
  // On a phone, first the two of them, and then who they are looking at.
  { id: "beret", says: [null, "promesera"], enter: "fade", tall: [0.4, 0], slow: 5 },
  { id: "grill", says: ["roca", null], enter: "wipe", tall: [1, 0.6] },
  { id: "choripan", says: [null, "roca"], enter: "fade", tall: [0.7, 0.25] },
  { id: "bell", says: [null], music: "partido", enter: "flash", tall: [0, 0.35] },
  {
    id: "rivals",
    says: [null, "roca"],
    enter: "iris",
    tall: [0, 1],
    wide: [{ x: 0.5, y: 0.7, z: 1.3 }, { z: 1 }],
    slow: 7,
  },
];
