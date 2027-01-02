/** The songs of its section and table, in turn; written in scripts/music/scores/mahjong.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "calm",
  songs: [
    {
      title: { es: "Estanque de jade", en: "Jade Pond" },
      category: "calm",
      file: "/audio/mahjong/bamboo-garden.ogg",
    },
    {
      title: { es: "Grullas al alba", en: "Cranes at Dawn" },
      category: "calm",
      file: "/audio/mahjong/east-wind.ogg",
    },
    {
      title: { es: "Linternas de papel", en: "Paper Lanterns" },
      category: "calm",
      file: "/audio/mahjong/one-hundred-forty-four.ogg",
    },
  ],
} satisfies GameMusic;
