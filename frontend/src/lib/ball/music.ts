/** The songs of its section and table, in turn; written in scripts/music/scores/ball.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "jazz",
  songs: [
    {
      title: { es: "Swing sinvergüenza", en: "Shameless Swing" },
      category: "jazz",
      file: "/audio/ball/follow-the-cup.ogg",
    },
    {
      title: { es: "Klezmer chiflado", en: "Crazy Klezmer" },
      category: "world",
      file: "/audio/ball/the-shuffler.ogg",
    },
    {
      title: { es: "Habanera hipnótica", en: "Hypnotic Habanera" },
      category: "tropical",
      file: "/audio/ball/three-cups.ogg",
    },
  ],
} satisfies GameMusic;
