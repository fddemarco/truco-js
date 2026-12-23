/** Solitario in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "solitario",
  name: "Solitario",
  group: "solitarios",
  order: 13,
  hint: "hub.solitario",
  players: [1, 1],
  cards: [
    [12, "oro"],
    [11, "copa"],
    [10, "espada"],
    [7, "basto"],
  ],
  paint: ["#3f7a3d", "#276152", "#142f2b"],
} satisfies GameEntry;
