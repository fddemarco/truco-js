/** The songs of its section and table, in turn; written in scripts/music/scores/solitario.ts. */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "calm",
  songs: [
    {
      title: "La lámpara encendida",
      category: "calm",
      file: "/audio/solitario/nadie-te-apura.ogg",
    },
    { title: "Hilo de plata", category: "calm", file: "/audio/solitario/siete-columnas.ogg" },
    { title: "Invierno adentro", category: "calm", file: "/audio/solitario/tarde-de-lluvia.ogg" },
  ],
} satisfies GameMusic;
