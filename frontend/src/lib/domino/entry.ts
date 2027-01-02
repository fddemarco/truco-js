/** Dominó in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "domino",
  name: { es: "Dominó", en: "Dominoes" },
  group: "table",
  order: 9,
  hint: "hub.domino",
  players: [2, 4],
  art: ["/domino/5-3.svg", "/domino/6-6.svg", "/domino/6-5.svg"],
} satisfies GameEntry;
