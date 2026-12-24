/** Truco in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "truco",
  name: "Truco",
  group: "cartas",
  order: 1,
  hint: "hub.truco",
  players: [2, 6],
  inApp: "ready",
  cards: [
    [1, "espada"],
    [1, "basto"],
    [7, "espada"],
  ],
  paint: ["#2b7564", "#1f5560", "#14313b"],
} satisfies GameEntry;
