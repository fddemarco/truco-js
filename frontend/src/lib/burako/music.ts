/** The songs of its section and table, in turn; written in scripts/music/scores/burako.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "folklore",
  songs: [
    { title: "Chamamé del estero", category: "folklore", file: "/audio/burako/canasta-pura.ogg" },
    { title: "Choro travieso", category: "world", file: "/audio/burako/me-voy-al-muerto.ogg" },
    {
      title: "Domingo de neón",
      category: "soundtrack",
      file: "/audio/burako/domingo-en-familia.ogg",
    },
  ],
} satisfies GameMusic;
