/** Chinchón in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "chinchon",
  name: "Chinchón",
  group: "cartas",
  order: 3,
  hint: "hub.chinchon",
  players: [2, 4],
  inApp: "soon",
  cards: [
    [5, "copa"],
    [6, "copa"],
    [7, "copa"],
  ],
  paint: ["#8f5a1e", "#7a3f26", "#33201f"],
} satisfies GameEntry;
