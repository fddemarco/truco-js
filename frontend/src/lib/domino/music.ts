/** The songs of its section and table, in turn; written in scripts/music/scores/domino.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "tropical",
  songs: [
    {
      title: { es: "Merengue al mediodía", en: "Midday Merengue" },
      category: "tropical",
      file: "/audio/domino/double-six.ogg",
    },
    {
      title: { es: "Bachata bajo la lluvia", en: "Bachata in the Rain" },
      category: "tropical",
      file: "/audio/domino/the-deadlock.ogg",
    },
    {
      title: { es: "Marea de acero", en: "Steel Tide" },
      category: "carnival",
      file: "/audio/domino/sunny-square.ogg",
    },
  ],
} satisfies GameMusic;
