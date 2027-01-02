/** The songs of its section and table, in turn; written in scripts/music/scores/ludo.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "world",
  songs: [
    {
      title: { es: "Ska saltarín", en: "Bouncy Ska" },
      category: "world",
      file: "/audio/ludo/got-you.ogg",
    },
    {
      title: { es: "Monzón de colores", en: "Monsoon of Colours" },
      category: "world",
      file: "/audio/ludo/pachisi.ogg",
    },
    {
      title: { es: "Sol de Accra", en: "Accra Sun" },
      category: "world",
      file: "/audio/ludo/four-colours.ogg",
    },
  ],
} satisfies GameMusic;
