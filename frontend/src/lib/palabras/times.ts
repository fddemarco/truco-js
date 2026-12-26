/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás", ms: 500, kinds: [] },
  word: { what: "La palabra de los demás", ms: 1300, kinds: ["jugar"] },
  quiet: { what: "Un cambio de fichas o un pase", ms: 900, kinds: ["cambiar", "pasar"] },
  deal: { what: "El reparto", ms: 500, kinds: ["reparto"] },
} satisfies GameTimes;
