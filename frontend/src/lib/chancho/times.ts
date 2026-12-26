/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  deal: { what: "El reparto", ms: 600, kinds: ["reparto"] },
  pass: { what: "El pase de las cartas", ms: 380, kinds: ["pase"] },
  hand: { what: "Una mano a la mesa", ms: 120, kinds: ["chancho", "mano"] },
  round: { what: "El final de la ronda: quién fue el último", ms: 700, kinds: ["letra", "falsa"] },
} satisfies GameTimes;
