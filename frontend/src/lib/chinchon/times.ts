/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás, antes de robar", ms: 500, kinds: [] },
  draw: { what: "Una carta robada", ms: 450, kinds: ["robar"] },
  throw: { what: "Una carta tirada", ms: 650, kinds: ["tirar"] },
  cut: { what: "Un corte, y el final de la mano", ms: 1200, kinds: ["cortar", "fin_mano"] },
  chinchon: { what: "De más por un chinchón", ms: 1200, kinds: ["chinchon"] },
  deal: { what: "El reparto", ms: 700, kinds: ["reparto"] },
} satisfies GameTimes;
