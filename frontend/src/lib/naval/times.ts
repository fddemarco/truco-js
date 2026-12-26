/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensa el rival", ms: 500, kinds: [] },
  look: { what: "Lo que hizo su tiro", ms: 500, kinds: ["tirar"] },
  ownLook: { what: "Lo que hizo tu tiro", ms: 150, kinds: [] },
  pass: { what: "Antes de pasar el teléfono", ms: 1200, kinds: [] },
  start: { what: "Quién empieza", ms: 1100, kinds: ["empieza"] },
  end: { what: "De más al terminar", ms: 900, kinds: ["resultado"] },
} satisfies GameTimes;
