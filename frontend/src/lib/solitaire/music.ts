/** The songs of its section and table, in turn; written in scripts/music/scores/solitaire.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "calm",
  songs: [
    {
      title: { es: "La lámpara encendida", en: "The Lamp Is Lit" },
      category: "calm",
      file: "/audio/solitaire/no-rush.ogg",
    },
    {
      title: { es: "Hilo de plata", en: "Silver Thread" },
      category: "calm",
      file: "/audio/solitaire/seven-columns.ogg",
    },
    {
      title: { es: "Invierno adentro", en: "Deep in Winter" },
      category: "calm",
      file: "/audio/solitaire/rainy-afternoon.ogg",
    },
  ],
} satisfies GameMusic;
