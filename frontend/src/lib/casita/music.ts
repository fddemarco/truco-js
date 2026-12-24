/** The songs of its section and table, in turn; written in scripts/music/scores/casita.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "soundtrack",
  songs: [
    { title: "Sol de caramelo", category: "soundtrack", file: "/audio/casita/mi-casita.ogg" },
    { title: "Swing del bandido", category: "jazz", file: "/audio/casita/vecino-ladron.ogg" },
    { title: "Vals de cuerda", category: "soundtrack", file: "/audio/casita/carta-por-carta.ogg" },
  ],
} satisfies GameMusic;
