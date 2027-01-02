/** The songs of its section and table, in turn; written in scripts/music/scores/conga.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "tropical",
  songs: [
    {
      title: { es: "Son del Malecón", en: "Son of the Malecón" },
      category: "tropical",
      file: "/audio/conga/seven-in-a-run.ogg",
    },
    {
      title: { es: "Chachachá del chaparrón", en: "Cloudburst Cha-cha-chá" },
      category: "tropical",
      file: "/audio/conga/ace-of-coins.ogg",
    },
    {
      title: { es: "Brisa de palmar", en: "Palm Grove Breeze" },
      category: "tropical",
      file: "/audio/conga/cut-in-guajira.ogg",
    },
  ],
} satisfies GameMusic;
