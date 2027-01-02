import { hide, manner, stay, stroll, top } from "../acts";
import { CAT_FUR } from "../coats";
import { cat } from "../drawing";
import { paw } from "../kit";
import type { Rig } from "../rigs";

/** She pushes a match off the box, looking at you all the while. */
const pushMatch = top(() => [
  stay("sit", "gaze", 1800, { match: 0 }),
  stay("sit", "swat", 600, { match: 1 }),
  stay("sit", "gaze", 1400, { match: 1 }),
  stay("sit", "swat", 600, { match: 2 }),
  stay("sit", "gaze", 2200, { match: 2 }),
  stay("sit", "swat", 900, { match: 3 }),
  stay("sit", "gaze", 3000),
  stay("lie", "sleep", 9000),
]);

/** Nocturna, the mascot (drawing.ts). */
export default {
  id: "cat",
  name: { es: "Nocturna", en: "Nocturna" },
  draw: cat,
  head: { x: 168, half: 58, eyes: 64 },
  paw: paw(CAT_FUR.coat, CAT_FUR.outline),
  manner: manner({
    walking: "walk",
    speed: 0.62,
    asleep: "lie",
    found: "fangs",
    beaten: ["lie", "peek"],
    called: stay("sit", "gaze", 5000),
    // One eye; the light goes, and her eyes don't; her teeth.
    tapped: ({ mood }, taps) => {
      if (mood !== "gaze" && mood !== "sleep") return null;
      if (taps % 3 === 0) return [stay("lie", "peek", 2400)];
      return taps % 3 === 1 ? [stay("sit", "shadow", 4600)] : [stay("sit", "fangs", 2400)];
    },
    acts: [hide, pushMatch, stroll],
  }),
} satisfies Rig;
