/** The songs of its section and table, in turn; written in scripts/music/scores/naval.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "soundtrack",
  songs: [
    { title: "Velas al viento", category: "world", file: "/audio/naval/a-toda-vela.ogg" },
    { title: "Sonar en la niebla", category: "soundtrack", file: "/audio/naval/agua-agua.ogg" },
    {
      title: "Rumbo al horizonte",
      category: "soundtrack",
      file: "/audio/naval/carta-de-navegar.ogg",
    },
  ],
} satisfies GameMusic;
