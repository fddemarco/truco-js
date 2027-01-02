/** The songs of its section and table, in turn; written in scripts/music/scores/naval.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "soundtrack",
  songs: [
    {
      title: { es: "Velas al viento", en: "Sails to the Wind" },
      category: "world",
      file: "/audio/naval/full-sail.ogg",
    },
    {
      title: { es: "Sonar en la niebla", en: "Sonar in the Fog" },
      category: "soundtrack",
      file: "/audio/naval/two-misses.ogg",
    },
    {
      title: { es: "Rumbo al horizonte", en: "Towards the Horizon" },
      category: "soundtrack",
      file: "/audio/naval/sea-chart.ogg",
    },
  ],
} satisfies GameMusic;
