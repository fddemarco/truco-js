/** The songs of its section and table, in turn; written in scripts/music/scores/chancho.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "carnival",
  songs: [
    { title: "Fanfarria embarrada", category: "carnival", file: "/audio/chancho/chancho-va.ogg" },
    {
      title: "En puntas de pie",
      category: "soundtrack",
      file: "/audio/chancho/cuatro-iguales.ogg",
    },
    { title: "Cumbia del corral", category: "tropical", file: "/audio/chancho/mano-a-la-mesa.ogg" },
  ],
} satisfies GameMusic;
