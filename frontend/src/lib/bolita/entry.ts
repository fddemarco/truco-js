/** Dónde está la bolita in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "bolita",
  name: "¿Dónde está la bolita?",
  group: "solitarios",
  order: 15,
  hint: "hub.bolita",
  players: [1, 1],
  lessons: false,
  paced: false,
  art: ["/bolita/vasos.svg"],
} satisfies GameEntry;
