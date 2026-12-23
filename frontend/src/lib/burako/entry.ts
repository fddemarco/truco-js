/** Burako in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "burako",
  name: "Burako",
  group: "mesa",
  hint: "hub.burako",
  players: [2, 4],
  art: ["/burako/6-rojo.svg", "/burako/comodin.svg", "/burako/8-rojo.svg"],
} satisfies GameEntry;
