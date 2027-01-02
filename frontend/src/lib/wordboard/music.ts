/** The songs of its section and table, in turn; written in scripts/music/scores/wordboard.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "calm",
  songs: [
    {
      title: { es: "Bossa de sobremesa", en: "After-Lunch Bossa" },
      category: "jazz",
      file: "/audio/wordboard/seven-letters.ogg",
    },
    {
      title: { es: "Tres por café", en: "Three for Coffee" },
      category: "jazz",
      file: "/audio/wordboard/triple-word.ogg",
    },
    {
      title: { es: "Lluvia en lo-fi", en: "Lo-fi Rain" },
      category: "calm",
      file: "/audio/wordboard/is-that-a-word.ogg",
    },
  ],
} satisfies GameMusic;
