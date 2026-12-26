/**
 * How long each thing is shown at truco's table ($lib/times), used by $lib/animation. A canto's
 * follows the player's own setting for the cantos, and the others the animations' speed.
 */
import type { GameTimes } from "$lib/times.svelte";

export default {
  truco: {
    what: "Truco, retruco y vale cuatro",
    ms: 550,
    kinds: ["truco", "retruco", "vale_cuatro"],
  },
  envido: {
    what: "Envido, real envido y falta envido",
    ms: 550,
    kinds: ["envido", "real_envido", "falta_envido"],
  },
  flor: {
    what: "Flor y contraflor",
    ms: 550,
    kinds: ["flor", "contraflor", "contraflor_al_resto"],
  },
  respuesta: { what: "Quiero y no quiero", ms: 550, kinds: ["quiero", "no_quiero"] },
  tanto: { what: "El tanto dicho, y son buenas", ms: 550, kinds: ["declarar", "son_buenas"] },
  reclamo: {
    what: "Un reclamo y su respuesta",
    ms: 550,
    kinds: ["reclamar", "objetar", "pedir_perdon", "aceptar_perdon"],
  },
  carta: { what: "Una carta jugada", ms: 700, kinds: ["jugar"], paced: true },
  mazo: {
    what: "Alguien se va al mazo",
    ms: 700,
    kinds: ["me_voy_al_mazo", "nos_vamos_al_mazo", "tapar", "mostrar"],
    paced: true,
  },
  piensa: { what: "Piensa un bot, como mínimo", ms: 450, kinds: [], paced: true },
  duda: { what: "Lo que un bot puede tardar de más", ms: 900, kinds: [], paced: true },
  ronda: { what: "Quién ganó la ronda", ms: 1600, paced: true },
  envidoResuelto: {
    what: "Quién ganó el envido o la flor",
    ms: 1600,
    kinds: ["envido_resuelto", "flor_resuelta"],
    paced: true,
  },
  numeros: { what: "Entre un tanto y el siguiente", ms: 300, kinds: [], paced: true },
  finMano: { what: "El final de la mano", ms: 1600, kinds: ["fin_mano"], paced: true },
  reparto: { what: "El reparto", ms: 2400, paced: true },
  resultado: { what: "El final del partido", ms: 1600, paced: true },
} satisfies GameTimes;
