/** The songs of its section and table, in turn; written in scripts/music/scores/generala.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "carnival",
  songs: [
    { title: "Candombe caliente", category: "carnival", file: "/audio/generala/cubilete.ogg" },
    {
      title: "Murga medialuna",
      category: "carnival",
      file: "/audio/generala/generala-servida.ogg",
    },
    {
      title: "Brasas del Barrio Sur",
      category: "carnival",
      file: "/audio/generala/tercer-tiro.ogg",
    },
  ],
} satisfies GameMusic;
