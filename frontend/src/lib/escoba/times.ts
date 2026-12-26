/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás", ms: 550, kinds: [] },
  play: { what: "Una carta jugada", ms: 900, kinds: ["jugar"] },
  escoba: { what: "De más por una escoba", ms: 900, kinds: ["escoba"] },
  deal: { what: "El reparto", ms: 700, kinds: ["reparto"] },
  count: { what: "De más al terminar la mano", ms: 600, kinds: ["fin_mano"] },
} satisfies GameTimes;
