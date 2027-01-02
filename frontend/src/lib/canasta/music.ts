/** The songs of its section and table, in turn; written in scripts/music/scores/canasta.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "jazz",
  songs: [
    {
      title: { es: "Foxtrot de las cinco", en: "Five O'Clock Foxtrot" },
      category: "jazz",
      file: "/audio/canasta/tea-with-canasta.ogg",
    },
    {
      title: { es: "Bolero de terciopelo", en: "Velvet Bolero" },
      category: "tropical",
      file: "/audio/canasta/the-pile-is-mine.ogg",
    },
    {
      title: { es: "Zapatos de swing", en: "Swing Shoes" },
      category: "jazz",
      file: "/audio/canasta/joker.ogg",
    },
  ],
} satisfies GameMusic;
