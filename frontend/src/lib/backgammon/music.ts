/** The songs of its section and table, in turn; written in scripts/music/scores/backgammon.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "mediterranean",
  songs: [
    {
      title: "Bazar de Estambul",
      category: "mediterranean",
      file: "/audio/backgammon/dos-dados-en-estambul.ogg",
    },
    {
      title: "Puerto del Egeo",
      category: "mediterranean",
      file: "/audio/backgammon/la-barra-del-puerto.ogg",
    },
    {
      title: "Caravana de arena",
      category: "mediterranean",
      file: "/audio/backgammon/de-vuelta-a-casa.ogg",
    },
  ],
} satisfies GameMusic;
