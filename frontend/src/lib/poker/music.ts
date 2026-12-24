/** The songs of its section and table, in turn; written in scripts/music/scores/poker.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "jazz",
  songs: [
    { title: "Humo azul", category: "jazz", file: "/audio/poker/cara-de-poker.ogg" },
    { title: "Ragtime revoltoso", category: "jazz", file: "/audio/poker/all-in.ogg" },
    { title: "Blues del tren nocturno", category: "jazz", file: "/audio/poker/el-river.ogg" },
  ],
} satisfies GameMusic;
