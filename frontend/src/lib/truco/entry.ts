/** Truco in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "truco",
  name: { es: "Truco", en: "Truco" },
  group: "cards",
  order: 1,
  hint: "hub.truco",
  players: [2, 6],
  cards: [
    [1, "sword"],
    [1, "club"],
    [7, "sword"],
  ],
  paint: ["#2b7564", "#1f5560", "#14313b"],
} satisfies GameEntry;
