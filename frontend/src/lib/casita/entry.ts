/** Casita robada in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "casita",
  name: "Casita robada",
  group: "cartas",
  order: 6,
  hint: "hub.casita",
  players: [2, 4],
  inApp: "soon",
  cards: [
    [12, "oro"],
    [12, "copa"],
    [6, "espada"],
  ],
  paint: ["#336fa5", "#2b4c89", "#182441"],
} satisfies GameEntry;
