/** The songs of its section and table, in turn; written in scripts/music/scores/house.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "soundtrack",
  songs: [
    {
      title: { es: "Sol de caramelo", en: "Caramel Sun" },
      category: "soundtrack",
      file: "/audio/house/my-house.ogg",
    },
    {
      title: { es: "Swing del bandido", en: "Bandit's Swing" },
      category: "jazz",
      file: "/audio/house/thieving-neighbour.ogg",
    },
    {
      title: { es: "Vals de cuerda", en: "Wind-up Waltz" },
      category: "soundtrack",
      file: "/audio/house/card-by-card.ogg",
    },
  ],
} satisfies GameMusic;
