/** The songs of its section and table, in turn; written in scripts/music/scores/conga.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "tropical",
  songs: [
    { title: "Son del Malecón", category: "tropical", file: "/audio/conga/siete-en-escalera.ogg" },
    { title: "Chachachá del chaparrón", category: "tropical", file: "/audio/conga/as-de-oros.ogg" },
    {
      title: "Brisa de palmar",
      category: "tropical",
      file: "/audio/conga/corto-en-la-guajira.ogg",
    },
  ],
} satisfies GameMusic;
