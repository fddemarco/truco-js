/** How long each thing is shown at the table ($lib/times), at the slowest-looking speed, ×1: the
 * one it comes with is ×2. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás", ms: 700, kinds: [], paced: true },
  look: { what: "Los dados de los demás", ms: 1100, kinds: ["tirar"], paced: true },
  write: { what: "Lo que anotan los demás", ms: 2200, kinds: ["anotar"], paced: true },
  start: { what: "El comienzo", ms: 1400, kinds: ["reparto"], paced: true },
  servida: { what: "De más por una servida", ms: 3600, kinds: ["servida"], paced: true },
} satisfies GameTimes;
