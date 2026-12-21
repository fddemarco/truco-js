/**
 * Chinchón's Modo Fiesta in the UI (docs/party-mode.md §11): each modifier's words and look,
 * on truco's markers (shape = audience, icon = meaning, colour = power). The server's
 * catalogue is `backend/app/chinchon/party.py`; ids shared with truco reuse its icons.
 */
import type { Catalogue } from "$lib/party/catalog";

export const CHINCHON_PARTY: Catalogue = {
  corte_libre: {
    scope: "mesa",
    power: 3,
    es: ["Corte libre", "Se puede cortar con hasta diez puntos sueltos."],
    en: ["Corte libre", "You may cut with up to ten loose points."],
    icon: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 20 20"/><path d="M8.1 15.9 20 4"/>',
  },
  menos_veinte: {
    scope: "mesa",
    power: 2,
    es: ["Menos veinte", "Cortar sin nada suelto resta 20."],
    en: ["Menos veinte", "A cut with nothing loose scores -20."],
    icon: '<path d="M3 12h4"/><path d="M9 8a2.5 2.5 0 0 1 5 0c0 2-5 5-5 8h5"/><rect x="16" y="6" width="5" height="10" rx="2.5"/>',
  },
  pozo_cerrado: {
    scope: "mesa",
    power: 2,
    es: ["Pozo cerrado", "Por una mano nadie levanta del pozo: todo sale del mazo."],
    en: [
      "Pozo cerrado",
      "For one hand nobody takes from the pozo: every card comes from the mazo.",
    ],
    icon: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><path d="M12 15v2"/>',
  },
  mazo_corto: {
    scope: "mesa",
    power: 1,
    es: ["Mazo corto", "El pozo no vuelve al mazo: la mano termina cuando el mazo se acaba."],
    en: ["Mazo corto", "The pozo never becomes the mazo: the hand ends when the mazo runs out."],
    icon: '<rect x="6" y="9" width="12" height="12" rx="2"/><path d="M8 6h8"/><path d="M10 3h4"/>',
  },
  doble_o_nada: {
    scope: "mesa",
    power: 3,
    es: ["Doble o nada", "Los puntos de la próxima mano valen doble (un menos diez también)."],
    en: ["Doble o nada", "The next hand's points count double (a menos diez too)."],
  },
  borron: {
    scope: "jugador",
    power: 3,
    es: ["Borrón", "Este jugador baja diez puntos (nunca de 0)."],
    en: ["Borrón", "This player's score drops by ten (never below 0)."],
    icon: '<path d="m7 21-4-4L14 6l4 4z"/><path d="m11 9 4 4"/><path d="M7 21h14"/>',
  },
  al_reves: {
    scope: "mesa",
    power: 4,
    es: [
      "Al revés",
      "El que más puntos tiene y el que menos (de los que siguen) cambian sus puntos; ninguno se mueve más de quince.",
    ],
    en: [
      "Al revés",
      "The players with the most and the fewest points (of those still in) swap scores; none moves more than fifteen.",
    ],
  },
  segunda_vida: {
    scope: "jugador",
    power: 3,
    es: [
      "Segunda vida",
      "Una vez, cuando este jugador pasa el límite, vuelve con los puntos del que más tiene, como en el reenganche.",
    ],
    en: [
      "Segunda vida",
      "Once, when this player passes the limit, they come back with the highest score still in, as with the reenganche.",
    ],
    icon: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/><path d="M12 10v5"/><path d="M9.5 12.5h5"/>',
  },
};
