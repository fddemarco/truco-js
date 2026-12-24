/** The songs of its section and table, in turn; written in scripts/music/scores/chinchon.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "mediterranean",
  songs: [
    { title: "Fiebre flamenca", category: "mediterranean", file: "/audio/chinchon/menos-diez.ogg" },
    {
      title: "Arena y sol",
      category: "mediterranean",
      file: "/audio/chinchon/la-ultima-carta.ogg",
    },
    {
      title: "Patio de naranjos",
      category: "mediterranean",
      file: "/audio/chinchon/escalera-de-copas.ogg",
    },
  ],
} satisfies GameMusic;
