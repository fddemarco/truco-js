/** The songs of its section and table, in turn; written in scripts/music/scores/generala.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "carnival",
  songs: [
    {
      title: { es: "Candombe caliente", en: "Hot Candombe" },
      category: "carnival",
      file: "/audio/generala/dice-shaker.ogg",
    },
    {
      title: { es: "Murga medialuna", en: "Crescent Murga" },
      category: "carnival",
      file: "/audio/generala/generala-served.ogg",
    },
    {
      title: { es: "Brasas del Barrio Sur", en: "Embers of Barrio Sur" },
      category: "carnival",
      file: "/audio/generala/third-roll.ogg",
    },
  ],
} satisfies GameMusic;
