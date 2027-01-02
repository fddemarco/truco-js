/** Pig in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "pig",
  name: { es: "Chancho va", en: "Pig" },
  group: "cards",
  order: 5,
  hint: "hub.pig",
  players: [3, 6],
  cards: [
    [4, "sword"],
    [4, "club"],
    [4, "coin"],
    [4, "cup"],
  ],
  paint: ["#a8436f", "#77325f", "#301733"],
} satisfies GameEntry;
