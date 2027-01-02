import { calm, hide, manner, other, stay, stroll, walk, type Act } from "../acts";
import { DOG_FUR } from "../coats";
import { dog } from "../drawing";
import { paw } from "../kit";
import type { Rig } from "../rigs";

/** He throws himself the ball, and goes after it. */
const fetch: Act = (me, room, luck) => {
  const to = other(room.walk, undefined, luck());
  return to
    ? [
        calm(me, 500, { ball: to }),
        walk(me, to, { ball: to }),
        stay("bow", "play", 5000),
        walk(me, "home"),
      ]
    : null;
};

/** Popcorn, the mascot by day (drawing.ts). */
export default {
  id: "dog",
  name: { es: "Pochoclo", en: "Popcorn" },
  draw: () => dog,
  head: { x: 150, half: 63, eyes: 116 },
  paw: paw(DOG_FUR.coat, DOG_FUR.outline),
  manner: manner({
    calm: "wait",
    speed: 0.95,
    beaten: ["sit", "happy"],
    rests: [[stay("sit", "wait", 7000)], [stay("bow", "play", 5000), stay("sit", "wait", 3000)]],
    ball: true,
    called: stay("bow", "play", 5000),
    tapped: ({ mood }) => (mood === "happy" ? null : [stay("sit", "happy", 3000)]),
    acts: [hide, fetch, stroll],
  }),
} satisfies Rig;
