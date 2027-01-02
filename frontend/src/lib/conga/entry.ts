/** Conga in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "conga",
  name: { es: "Conga", en: "Conga" },
  group: "cards",
  order: 4,
  hint: "hub.conga",
  players: [2, 4],
  cards: [
    [11, "cup"],
    [12, "cup"],
    [1, "coin"],
  ],
  paint: ["#7d4796", "#523579", "#241b3b"],
} satisfies GameEntry;
