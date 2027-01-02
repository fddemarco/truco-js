/** The songs of its section and table, in turn; written in scripts/music/scores/checkers.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "tango",
  songs: [
    {
      title: { es: "Tango tenaz", en: "Tenacious Tango" },
      category: "tango",
      file: "/audio/checkers/give-one-away.ogg",
    },
    {
      title: { es: "Vals de los jacarandás", en: "Jacaranda Waltz" },
      category: "tango",
      file: "/audio/checkers/park-bench.ogg",
    },
    {
      title: { es: "Zamba del pañuelo", en: "Handkerchief Zamba" },
      category: "folklore",
      file: "/audio/checkers/crowned-king.ogg",
    },
  ],
} satisfies GameMusic;
