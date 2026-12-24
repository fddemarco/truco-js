/** Escoba de 15 in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "escoba",
  name: "Escoba de 15",
  group: "cartas",
  order: 2,
  hint: "hub.escoba",
  players: [2, 4],
  inApp: "soon",
  cards: [
    [7, "oro"],
    [5, "copa"],
    [3, "basto"],
  ],
  paint: ["#a8452f", "#7d3142", "#331a29"],
} satisfies GameEntry;
