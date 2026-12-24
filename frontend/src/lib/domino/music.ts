/** The songs of its section and table, in turn; written in scripts/music/scores/domino.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "tropical",
  songs: [
    { title: "Merengue al mediodía", category: "tropical", file: "/audio/domino/doble-seis.ogg" },
    { title: "Bachata bajo la lluvia", category: "tropical", file: "/audio/domino/la-tranca.ogg" },
    { title: "Marea de acero", category: "carnival", file: "/audio/domino/plaza-al-sol.ogg" },
  ],
} satisfies GameMusic;
