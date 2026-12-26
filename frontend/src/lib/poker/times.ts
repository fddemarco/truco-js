/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/poker/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  irse: { what: "Irse", ms: 750 },
  pasar: { what: "Pasar", ms: 750 },
  igualar: { what: "Igualar", ms: 950 },
  apostar: { what: "Apostar", ms: 1100 },
  subir: { what: "Subir", ms: 1100 },
  calle: { what: "Una calle nueva", ms: 1100 },
  mostrar: { what: "Las cartas a la vista", ms: 1800 },
  pozo: { what: "Quién se lleva el pozo", ms: 1800 },
  deal: { what: "El reparto", ms: 900, kinds: ["reparto"] },
} satisfies GameTimes;
