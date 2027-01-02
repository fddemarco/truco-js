/**
 * The songs of its section and table, in turn. The first two came with the app's first sounds;
 * the others are written in scripts/music/scores/truco.ts.
 */
import type { GameMusic } from "$lib/songs";

export default {
  playlist: "tango",
  songs: [
    {
      title: { es: "Neblina en San Telmo", en: "Mist in San Telmo" },
      category: "tango",
      file: "/audio/music-1.ogg",
    },
    {
      title: { es: "Luces de Corrientes", en: "Lights of Corrientes" },
      category: "tango",
      file: "/audio/music-2.ogg",
    },
    {
      title: { es: "Milonga de medianoche", en: "Midnight Milonga" },
      category: "tango",
      file: "/audio/truco/vale-cuatro.ogg",
    },
    {
      title: { es: "Chacarera chúcara", en: "Untamed Chacarera" },
      category: "folklore",
      file: "/audio/truco/quiero-retruco.ogg",
    },
    {
      title: { es: "Milonga relámpago", en: "Lightning Milonga" },
      category: "tango",
      file: "/audio/truco/falta-envido.ogg",
    },
    {
      title: { es: "Pampa larga", en: "Long Pampa" },
      category: "folklore",
      file: "/audio/truco/ancho-of-clubs.ogg",
    },
    {
      title: { es: "Gato con espuelas", en: "Gato with Spurs" },
      category: "folklore",
      file: "/audio/truco/top-seven.ogg",
    },
    {
      title: { es: "El último farol", en: "The Last Streetlamp" },
      category: "tango",
      file: "/audio/truco/son-buenas.ogg",
    },
    {
      title: { es: "Carnavalito del cerro", en: "Hillside Carnavalito" },
      category: "folklore",
      file: "/audio/truco/pica-pica.ogg",
    },
    {
      title: { es: "Luna de Barracas", en: "Barracas Moon" },
      category: "tango",
      file: "/audio/truco/real-envido.ogg",
    },
    {
      title: { es: "Malambo de fuego", en: "Malambo of Fire" },
      category: "folklore",
      file: "/audio/truco/ancho-of-swords.ogg",
    },
    {
      title: { es: "Furia porteña", en: "Buenos Aires Fury" },
      category: "tango",
      file: "/audio/truco/fold.ogg",
    },
    {
      title: { es: "Cueca del viñedo", en: "Vineyard Cueca" },
      category: "folklore",
      file: "/audio/truco/contraflor-al-resto.ogg",
    },
    {
      title: { es: "Río arriba", en: "Upriver" },
      category: "folklore",
      file: "/audio/truco/lower-to-upper-half.ogg",
    },
  ],
} satisfies GameMusic;
