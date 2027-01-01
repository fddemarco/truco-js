/** How long each thing is shown at the table ($lib/times), at the slowest-looking speed, ×1: the
 * one it comes with is ×2. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás", ms: 1100, kinds: [], paced: true },
  play: { what: "Una carta jugada", ms: 1800, kinds: ["jugar"], paced: true },
  escoba: { what: "De más por una escoba", ms: 1800, kinds: ["escoba"], paced: true },
  deal: { what: "El reparto", ms: 1400, kinds: ["reparto"], paced: true },
  count: { what: "De más al terminar la mano", ms: 1200, kinds: ["fin_mano"], paced: true },
  read: { what: "La cuenta de la mano, como mínimo", ms: 7000, kinds: ["cuenta"], paced: true },
} satisfies GameTimes;
