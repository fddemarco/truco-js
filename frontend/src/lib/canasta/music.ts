/** The songs of its section and table, in turn; written in scripts/music/scores/canasta.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "jazz",
  songs: [
    { title: "Foxtrot de las cinco", category: "jazz", file: "/audio/canasta/te-con-canasta.ogg" },
    {
      title: "Bolero de terciopelo",
      category: "tropical",
      file: "/audio/canasta/el-pozo-es-mio.ogg",
    },
    { title: "Zapatos de swing", category: "jazz", file: "/audio/canasta/comodin.ogg" },
  ],
} satisfies GameMusic;
