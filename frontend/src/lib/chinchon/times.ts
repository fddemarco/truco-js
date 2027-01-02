/** How long each thing is shown at the table ($lib/times), at the slowest-looking speed, ×1: the
 * one it comes with is ×2. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The others think, before drawing", ms: 1000, kinds: [], paced: true },
  draw: { what: "A card drawn", ms: 900, kinds: ["draw"], paced: true },
  throw: { what: "A card thrown", ms: 1300, kinds: ["discard"], paced: true },
  cut: {
    what: "A cut, and the end of the hand",
    ms: 2400,
    kinds: ["cut", "hand_end"],
    paced: true,
  },
  chinchon: { what: "Extra for a chinchón", ms: 2400, kinds: ["chinchon"], paced: true },
  deal: { what: "The deal", ms: 1400, kinds: ["deal"], paced: true },
  read: { what: "The hand's count, at least", ms: 7000, kinds: ["cuenta"], paced: true },
} satisfies GameTimes;
