/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensa el rival", ms: 900, kinds: [], paced: true },
  leg: { what: "Una pieza, de casilla a casilla", ms: 520, kinds: ["jugar"], paced: true },
  look: { what: "La jugada hecha, antes de la próxima", ms: 300, kinds: [], paced: true },
  blow: { what: "Una pieza soplada", ms: 1300, kinds: ["soplar"], paced: true },
  start: { what: "Quién tiene las blancas", ms: 1500, kinds: ["reparto"], paced: true },
  end: { what: "De más al terminar", ms: 900, kinds: ["resultado"], paced: true },
} satisfies GameTimes;
