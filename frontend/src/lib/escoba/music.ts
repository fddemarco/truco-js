/** The songs of its section and table, in turn; written in scripts/music/scores/escoba.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "mediterranean",
  songs: [
    {
      title: "Tarantella turbulenta",
      category: "mediterranean",
      file: "/audio/escoba/quince-justo.ogg",
    },
    {
      title: "Luna de Nápoles",
      category: "mediterranean",
      file: "/audio/escoba/siete-de-oros.ogg",
    },
    {
      title: "Polka patas arriba",
      category: "mediterranean",
      file: "/audio/escoba/mesa-limpia.ogg",
    },
  ],
} satisfies GameMusic;
