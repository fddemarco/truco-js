/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás", ms: 250, kinds: [] },
  look: { what: "El número, antes de mover", ms: 250, kinds: ["tirar"] },
  news: { what: "Un turno perdido: por qué", ms: 900, kinds: [] },
  start: { what: "El comienzo", ms: 700, kinds: ["reparto"] },
} satisfies GameTimes;
