/**
 * The songs of its section and table, in turn. The first two came with the app's first sounds;
 * the others are written in scripts/music/scores/truco.ts.
 */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "tango",
  songs: [
    { title: "Neblina en San Telmo", category: "tango", file: "/audio/music-1.ogg" },
    { title: "Luces de Corrientes", category: "tango", file: "/audio/music-2.ogg" },
    { title: "Milonga de medianoche", category: "tango", file: "/audio/truco/vale-cuatro.ogg" },
    { title: "Chacarera chúcara", category: "folklore", file: "/audio/truco/quiero-retruco.ogg" },
    { title: "Milonga relámpago", category: "tango", file: "/audio/truco/falta-envido.ogg" },
    { title: "Pampa larga", category: "folklore", file: "/audio/truco/el-ancho-de-basto.ogg" },
    { title: "Gato con espuelas", category: "folklore", file: "/audio/truco/siete-bravo.ogg" },
    { title: "El último farol", category: "tango", file: "/audio/truco/son-buenas.ogg" },
    { title: "Carnavalito del cerro", category: "folklore", file: "/audio/truco/pica-pica.ogg" },
    { title: "Luna de Barracas", category: "tango", file: "/audio/truco/real-envido.ogg" },
    {
      title: "Malambo de fuego",
      category: "folklore",
      file: "/audio/truco/el-ancho-de-espada.ogg",
    },
    { title: "Furia porteña", category: "tango", file: "/audio/truco/al-mazo.ogg" },
    {
      title: "Cueca del viñedo",
      category: "folklore",
      file: "/audio/truco/contraflor-al-resto.ogg",
    },
    { title: "Río arriba", category: "folklore", file: "/audio/truco/de-malas-a-buenas.ogg" },
  ],
} satisfies GameMusic;
