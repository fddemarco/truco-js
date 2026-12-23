/** Letrero in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";
import { NAME } from "./types";

export default {
  id: "palabras",
  name: NAME,
  group: "mesa",
  order: 10,
  hint: "hub.palabras",
  players: [2, 4],
  art: ["/palabras/tablero.svg"],
} satisfies GameEntry;
