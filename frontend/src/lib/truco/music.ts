/**
 * The songs of its section and table, in turn. The first two came with the app's first sounds;
 * the others are written in scripts/music/scores/truco.ts.
 */
import type { Song } from "$lib/songs";

export default [
  { title: "Primera mano", file: "/audio/music-1.ogg" },
  { title: "Segunda mano", file: "/audio/music-2.ogg" },
  { title: "Vale cuatro", file: "/audio/truco/vale-cuatro.ogg" },
  { title: "Quiero retruco", file: "/audio/truco/quiero-retruco.ogg" },
  { title: "Falta envido", file: "/audio/truco/falta-envido.ogg" },
  { title: "El ancho de basto", file: "/audio/truco/el-ancho-de-basto.ogg" },
  { title: "Siete bravo", file: "/audio/truco/siete-bravo.ogg" },
  { title: "Son buenas", file: "/audio/truco/son-buenas.ogg" },
  { title: "Pica-pica", file: "/audio/truco/pica-pica.ogg" },
  { title: "Real envido", file: "/audio/truco/real-envido.ogg" },
  { title: "El ancho de espada", file: "/audio/truco/el-ancho-de-espada.ogg" },
  { title: "Al mazo", file: "/audio/truco/al-mazo.ogg" },
  { title: "Contraflor al resto", file: "/audio/truco/contraflor-al-resto.ogg" },
  { title: "De malas a buenas", file: "/audio/truco/de-malas-a-buenas.ogg" },
] satisfies Song[];
