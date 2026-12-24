/** The songs of its section and table, in turn; written in scripts/music/scores/ludo.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "world",
  songs: [
    { title: "Ska saltarín", category: "world", file: "/audio/ludo/te-comi.ogg" },
    { title: "Monzón de colores", category: "world", file: "/audio/ludo/pachisi.ogg" },
    { title: "Sol de Accra", category: "world", file: "/audio/ludo/cuatro-colores.ogg" },
  ],
} satisfies GameMusic;
