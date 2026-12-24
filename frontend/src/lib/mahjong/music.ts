/** The songs of its section and table, in turn; written in scripts/music/scores/mahjong.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "calm",
  songs: [
    { title: "Estanque de jade", category: "calm", file: "/audio/mahjong/jardin-de-bambu.ogg" },
    { title: "Grullas al alba", category: "calm", file: "/audio/mahjong/viento-del-este.ogg" },
    {
      title: "Linternas de papel",
      category: "calm",
      file: "/audio/mahjong/ciento-cuarenta-y-cuatro.ogg",
    },
  ],
} satisfies GameMusic;
