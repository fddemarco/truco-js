/** The songs of its section and table, in turn; written in scripts/music/scores/chinchon.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "mediterranean",
  songs: [
    {
      title: { es: "Fiebre flamenca", en: "Flamenco Fever" },
      category: "mediterranean",
      file: "/audio/chinchon/minus-ten.ogg",
    },
    {
      title: { es: "Arena y sol", en: "Sand and Sun" },
      category: "mediterranean",
      file: "/audio/chinchon/last-card.ogg",
    },
    {
      title: { es: "Patio de naranjos", en: "Orange Tree Courtyard" },
      category: "mediterranean",
      file: "/audio/chinchon/run-of-cups.ogg",
    },
  ],
} satisfies GameMusic;
