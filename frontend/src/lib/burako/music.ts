/** The songs of its section and table, in turn; written in scripts/music/scores/burako.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "folklore",
  songs: [
    {
      title: { es: "Chamamé del estero", en: "Marshland Chamamé" },
      category: "folklore",
      file: "/audio/burako/clean-canasta.ogg",
    },
    {
      title: { es: "Choro travieso", en: "Mischievous Choro" },
      category: "world",
      file: "/audio/burako/taking-the-pot.ogg",
    },
    {
      title: { es: "Domingo de neón", en: "Neon Sunday" },
      category: "soundtrack",
      file: "/audio/burako/family-sunday.ogg",
    },
  ],
} satisfies GameMusic;
