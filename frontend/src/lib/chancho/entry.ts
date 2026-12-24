/** Chancho va in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "chancho",
  name: "Chancho va",
  group: "cartas",
  order: 5,
  hint: "hub.chancho",
  players: [3, 6],
  inApp: "soon",
  cards: [
    [4, "espada"],
    [4, "basto"],
    [4, "oro"],
    [4, "copa"],
  ],
  paint: ["#a8436f", "#77325f", "#301733"],
} satisfies GameEntry;
