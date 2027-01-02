/** How long each thing is shown at the table ($lib/times), at the slowest-looking speed, ×1: the
 * one it comes with is ×2. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The others think", ms: 1100, kinds: [], paced: true },
  play: { what: "A card played", ms: 1800, kinds: ["play"], paced: true },
  escoba: { what: "Extra for an escoba", ms: 1800, kinds: ["escoba"], paced: true },
  deal: { what: "The deal", ms: 1400, kinds: ["deal"], paced: true },
  count: { what: "Extra at the end of the hand", ms: 1200, kinds: ["hand_end"], paced: true },
  read: { what: "The hand's count, at least", ms: 7000, kinds: ["cuenta"], paced: true },
} satisfies GameTimes;
