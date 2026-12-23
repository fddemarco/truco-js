/** Generala in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "generala",
  name: "Generala",
  group: "mesa",
  order: 11,
  hint: "hub.generala",
  players: [2, 6],
  art: ["/generala/dados.svg"],
} satisfies GameEntry;
