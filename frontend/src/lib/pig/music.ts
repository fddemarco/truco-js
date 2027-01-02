/** The songs of its section and table, in turn; written in scripts/music/scores/pig.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "carnival",
  songs: [
    {
      title: { es: "Fanfarria embarrada", en: "Muddy Fanfare" },
      category: "carnival",
      file: "/audio/pig/pig.ogg",
    },
    {
      title: { es: "En puntas de pie", en: "On Tiptoe" },
      category: "soundtrack",
      file: "/audio/pig/four-alike.ogg",
    },
    {
      title: { es: "Cumbia del corral", en: "Corral Cumbia" },
      category: "tropical",
      file: "/audio/pig/hand-on-the-table.ogg",
    },
  ],
} satisfies GameMusic;
