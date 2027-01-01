/** How long each thing is shown at the table ($lib/times), at the slowest-looking speed, ×1: the
 * one it comes with is ×2. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás, antes de robar", ms: 1000, kinds: [], paced: true },
  draw: { what: "Una carta robada", ms: 900, kinds: ["robar"], paced: true },
  throw: { what: "Una carta tirada", ms: 1300, kinds: ["tirar"], paced: true },
  cut: {
    what: "Un corte, y el final de la mano",
    ms: 2400,
    kinds: ["cortar", "fin_mano"],
    paced: true,
  },
  chinchon: { what: "De más por un chinchón", ms: 2400, kinds: ["chinchon"], paced: true },
  deal: { what: "El reparto", ms: 1400, kinds: ["reparto"], paced: true },
  read: { what: "La cuenta de la mano, como mínimo", ms: 7000, kinds: ["cuenta"], paced: true },
} satisfies GameTimes;
