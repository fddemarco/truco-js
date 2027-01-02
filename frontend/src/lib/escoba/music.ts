/** The songs of its section and table, in turn; written in scripts/music/scores/escoba.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "mediterranean",
  songs: [
    {
      title: { es: "Tarantella turbulenta", en: "Turbulent Tarantella" },
      category: "mediterranean",
      file: "/audio/escoba/exactly-fifteen.ogg",
    },
    {
      title: { es: "Luna de Nápoles", en: "Naples Moon" },
      category: "mediterranean",
      file: "/audio/escoba/seven-of-coins.ogg",
    },
    {
      title: { es: "Polka patas arriba", en: "Upside-Down Polka" },
      category: "mediterranean",
      file: "/audio/escoba/clean-sweep.ogg",
    },
  ],
} satisfies GameMusic;
