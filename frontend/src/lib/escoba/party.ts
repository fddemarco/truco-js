/**
 * Escoba's Modo Fiesta in the UI (docs/party-mode.md §11): each modifier's words and look,
 * on truco's markers (shape = audience, icon = meaning, colour = power). The server's
 * catalogue is `backend/app/escoba/party.py`; ids shared with truco reuse its icons.
 */
import type { Catalogue } from "$lib/party/catalog";
import { MOD_ICONS } from "$lib/party/icons";

export const ESCOBA_PARTY: Catalogue = {
  escoba_doble: {
    scope: "mesa",
    power: 2,
    es: ["Escoba doble", "Cada escoba vale dos puntos."],
    en: ["Escoba doble", "Every escoba is worth two points."],
    icon: '<path d="M14 3 9 13"/><path d="M5 13h8l2 8H3z"/><path d="M7 17l-1 4"/><path d="M11 17v4"/><path d="M18 4v4"/><path d="M16 6h4"/>',
  },
  fiebre_de_oro: {
    scope: "mesa",
    power: 2,
    es: ["Fiebre de oro", "Los oros y el siete de oro valen dos puntos cada uno."],
    en: ["Fiebre de oro", "The oros and the siete de oro are worth two points each."],
    icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M2 12h2"/><path d="M20 12h2"/>',
  },
  doble_o_nada: {
    scope: "mesa",
    power: 3,
    es: ["Doble o nada", "Los puntos de la próxima mano valen doble."],
    en: ["Doble o nada", "The next hand's points count double."],
  },
  a_la_vista: {
    scope: "mesa",
    power: 2,
    es: ["A la vista", "Se juega boca arriba: todos ven las cartas de todos."],
    en: ["A la vista", "Hands are played face up: everyone sees everyone's cards."],
    icon: MOD_ICONS.boca_arriba,
  },
  resto_mio: {
    scope: "equipo",
    power: 2,
    es: [
      "El resto es mío",
      "Las cartas que quedan en la mesa al final de cada mano son de este equipo, levante quien levante último.",
    ],
    en: [
      "El resto es mío",
      "The cards left on the table at the end of every hand go to this team, whoever lifted last.",
    ],
    icon: '<path d="M4 14h16"/><path d="M7 14l1-5h8l1 5"/><path d="M12 14v7"/><path d="m9 18 3 3 3-3"/>',
  },
  propina: {
    scope: "equipo",
    power: 1,
    es: ["Propina", "Este equipo suma un punto (nunca el que gana)."],
    en: ["Propina", "This team scores one point (never the winning one)."],
    icon: '<circle cx="12" cy="14" r="6"/><path d="M12 11v6"/><path d="M9 14h6"/><path d="M12 2v4"/><path d="m10 4 2 2 2-2"/>',
  },
  al_reves: {
    scope: "mesa",
    power: 4,
    es: ["Al revés", "El primero y el último cambian sus puntos; ninguno se mueve más de cinco."],
    en: ["Al revés", "The leader and the last swap scores; none moves more than five."],
  },
  robin_hood: {
    scope: "mesa",
    power: 2,
    es: ["Robin Hood", "El que va primero le da dos puntos al último (nunca lo pasa)."],
    en: ["Robin Hood", "The leader gives two points to the last (never past its own score)."],
  },
};
