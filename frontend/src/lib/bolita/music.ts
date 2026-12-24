/** The songs of its section and table, in turn; written in scripts/music/scores/bolita.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "jazz",
  songs: [
    { title: "Swing sinvergüenza", category: "jazz", file: "/audio/bolita/segui-el-vaso.ogg" },
    { title: "Klezmer chiflado", category: "world", file: "/audio/bolita/el-que-mezcla.ogg" },
    { title: "Habanera hipnótica", category: "tropical", file: "/audio/bolita/tres-vasos.ogg" },
  ],
} satisfies GameMusic;
