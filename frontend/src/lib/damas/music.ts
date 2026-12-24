/** The songs of its section and table, in turn; written in scripts/music/scores/damas.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "tango",
  songs: [
    { title: "Tango tenaz", category: "tango", file: "/audio/damas/regalas-una.ogg" },
    { title: "Vals de los jacarandás", category: "tango", file: "/audio/damas/banco-de-plaza.ogg" },
    { title: "Zamba del pañuelo", category: "folklore", file: "/audio/damas/dama-coronada.ogg" },
  ],
} satisfies GameMusic;
