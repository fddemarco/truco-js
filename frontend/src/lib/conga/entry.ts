/** Conga in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "conga",
  name: "Conga",
  group: "cartas",
  order: 4,
  hint: "hub.conga",
  players: [2, 4],
  inApp: "soon",
  cards: [
    [11, "copa"],
    [12, "copa"],
    [1, "oro"],
  ],
  paint: ["#7d4796", "#523579", "#241b3b"],
} satisfies GameEntry;
