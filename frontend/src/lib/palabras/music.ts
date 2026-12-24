/** The songs of its section and table, in turn; written in scripts/music/scores/palabras.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "calm",
  songs: [
    { title: "Bossa de sobremesa", category: "jazz", file: "/audio/palabras/siete-letras.ogg" },
    { title: "Tres por café", category: "jazz", file: "/audio/palabras/palabra-triple.ogg" },
    { title: "Lluvia en lo-fi", category: "calm", file: "/audio/palabras/eso-existe.ogg" },
  ],
} satisfies GameMusic;
