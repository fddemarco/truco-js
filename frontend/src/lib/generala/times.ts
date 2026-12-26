/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás", ms: 350, kinds: [] },
  look: { what: "Los dados de los demás", ms: 550, kinds: ["tirar"] },
  write: { what: "Lo que anotan los demás", ms: 1100, kinds: ["anotar"] },
  start: { what: "El comienzo", ms: 700, kinds: ["reparto"] },
  servida: { what: "De más por una servida", ms: 1800, kinds: ["servida"] },
} satisfies GameTimes;
