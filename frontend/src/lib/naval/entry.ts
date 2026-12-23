/** Batalla naval in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "naval",
  name: "Batalla naval",
  group: "mesa",
  order: 12,
  hint: "hub.naval",
  players: [2, 2],
  art: ["/naval/mar.svg"],
} satisfies GameEntry;
