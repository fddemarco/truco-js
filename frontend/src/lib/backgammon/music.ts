/** The songs of its section and table, in turn; written in scripts/music/scores/backgammon.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "mediterranean",
  songs: [
    {
      title: { es: "Bazar de Estambul", en: "Istanbul Bazaar" },
      category: "mediterranean",
      file: "/audio/backgammon/two-dice-in-istanbul.ogg",
    },
    {
      title: { es: "Puerto del Egeo", en: "Aegean Harbour" },
      category: "mediterranean",
      file: "/audio/backgammon/harbour-bar.ogg",
    },
    {
      title: { es: "Caravana de arena", en: "Sand Caravan" },
      category: "mediterranean",
      file: "/audio/backgammon/heading-home.ogg",
    },
  ],
} satisfies GameMusic;
