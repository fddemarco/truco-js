/** Generala in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "generala",
  name: { es: "Generala", en: "Generala" },
  group: "table",
  order: 11,
  hint: "hub.generala",
  players: [2, 6],
  art: ["/generala/dice.svg"],
} satisfies GameEntry;
