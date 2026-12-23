/**
 * Modo Fiesta (docs/party-mode.md) in the UI: what each modifier is called, what it does and
 * how its marker looks. A marker reads three ways at once:
 *
 * - its **shape** says who it affects: a circle for one player (jugador), a shield for a team
 *   (equipo), a hexagon for the whole table (mesa);
 * - its **icon** says what it does (icons.ts in this folder);
 * - its **colour** says how strong it is (its power, 1 to 5).
 *
 * The server is the source of truth for the catalogue (`GET /api/games/party/modifiers`); this
 * file only adds words and looks, and falls back to the id for a modifier it doesn't know.
 * A power's text speaks of whoever uses it, never of "you": the table shows it for the rivals'
 * powers too. Game terms stay in Spanish in every locale (CLAUDE.md).
 */
import { i18n } from "$lib/i18n.svelte";

export type Scope = "jugador" | "equipo" | "mesa";

export interface Entry {
  scope: Scope;
  power: number;
  es: [name: string, text: string];
  en: [name: string, text: string];
  /** Its icon (24×24 line drawing); else truco's icon of the same id (icons.ts). */
  icon?: string;
}

/**
 * A game's modifiers. Truco's is `MODIFIERS`; escoba and chinchón keep theirs beside their
 * tables (`lib/<game>/party.ts`) and pass it to the markers, the strip and the reveal.
 */
export type Catalogue = Record<string, Entry>;

export const MODIFIERS: Catalogue = {
  // jugador
  robo: {
    scope: "jugador",
    power: 4,
    es: ["Robo", "Cambia una carta propia por una al azar del rival que elija quien lo usa."],
    en: ["Robo", "Swaps a card of whoever uses it for a random one of the rival they choose."],
  },
  cambio: {
    scope: "jugador",
    power: 2,
    es: ["Cambio", "Quien lo usa descarta una carta y saca otra del mazo."],
    en: ["Cambio", "Whoever uses it discards a card and draws another from the deck."],
  },
  comodin_blanco: {
    scope: "jugador",
    power: 2,
    es: [
      "Comodín blanco",
      "Una carta propia pasa al palo que elija quien lo usa; el número sale al azar.",
    ],
    en: [
      "Comodín blanco",
      "A card of whoever uses it becomes the suit they choose; the number is drawn.",
    ],
  },
  comodin_negro: {
    scope: "jugador",
    power: 3,
    es: [
      "Comodín negro",
      "Una carta propia pasa al número que elija quien lo usa; el palo sale al azar.",
    ],
    en: [
      "Comodín negro",
      "A card of whoever uses it becomes the number they choose; the suit is drawn.",
    ],
  },
  barajar_de_nuevo: {
    scope: "jugador",
    power: 3,
    es: ["Barajar de nuevo", "Un rival que todavía no jugó recibe una mano nueva."],
    en: ["Barajar de nuevo", "A rival who hasn't played yet gets a whole new hand."],
  },
  espia: {
    scope: "jugador",
    power: 2,
    es: ["Espía", "Quien lo usa ve una carta al azar de un rival (nadie más la ve)."],
    en: ["Espía", "Whoever uses it sees one random card of a rival (nobody else does)."],
  },
  mudo: {
    scope: "jugador",
    power: 2,
    es: ["Mudo", "Un rival no puede cantar envido esta mano (sí responder)."],
    en: ["Mudo", "A rival can't sing envido this mano (they may still answer)."],
  },
  ancho_asegurado: {
    scope: "jugador",
    power: 3,
    es: ["Ancho asegurado", "En el próximo reparto, el más cerca de mano recibe un 3 o mejor."],
    en: ["Ancho asegurado", "At the next deal, the player nearest the mano gets a 3 or better."],
  },
  carta_oculta: {
    scope: "jugador",
    power: 1,
    es: [
      "Carta oculta",
      "Una carta marcada se juega boca abajo y se da vuelta al cerrar la ronda.",
    ],
    en: ["Carta oculta", "A marked card is played face down and turned up when its ronda closes."],
  },
  carta_falsa: {
    scope: "jugador",
    power: 2,
    es: [
      "Carta falsa",
      "Una carta se hace pasar por otra para el envido. Si la desafían y es falsa, los rivales suman 1.",
    ],
    en: [
      "Carta falsa",
      "One card poses as another for the envido. If challenged and caught, the rivals score 1.",
    ],
  },
  carta_falsa_fuerte: {
    scope: "jugador",
    power: 3,
    es: [
      "Carta falsa fuerte",
      "Una carta se hace pasar por otra para el envido y el truco, y la mesa ve la falsa. Si la desafían y es falsa, los rivales suman 2.",
    ],
    en: [
      "Carta falsa fuerte",
      "One card poses as another for the envido and the truco, and the table sees the fake. If challenged and caught, the rivals score 2.",
    ],
  },
  // equipo
  seguro_de_truco: {
    scope: "equipo",
    power: 2,
    es: ["Seguro de truco", "Una vez, el no quiero del equipo a un truco no cuesta puntos."],
    en: ["Seguro de truco", "Once, the team's no quiero to a truco costs nothing."],
  },
  tanto_magico: {
    scope: "equipo",
    power: 2,
    es: ["Tanto mágico", "+3 a los tantos del equipo en el envido de esta mano."],
    en: ["Tanto mágico", "+3 to the team's tantos in this mano's envido."],
  },
  truco_cargado: {
    scope: "equipo",
    power: 2,
    es: ["Truco cargado", "El truco que canta el equipo esta mano vale uno más."],
    en: ["Truco cargado", "The truco the team sings this mano is worth one more."],
  },
  senas_claras: {
    scope: "equipo",
    power: 1,
    es: [
      "Señas claras",
      "Las señas del equipo llegan siempre a los compañeros y nunca a los rivales.",
    ],
    en: ["Señas claras", "The team's señas always reach its partners and never its rivals."],
  },
  rebobinar: {
    scope: "equipo",
    power: 3,
    es: ["Rebobinar", "Al perder una ronda que no define la mano, se vuelve a jugar."],
    en: ["Rebobinar", "After losing a ronda that doesn't decide the mano, play it again."],
  },
  pase_entre_socios: {
    scope: "equipo",
    power: 2,
    es: ["Pase entre socios", "Dos compañeros se pasan una carta cada uno."],
    en: ["Pase entre socios", "Two partners swap one card each."],
  },
  escudo: {
    scope: "equipo",
    power: 2,
    es: ["Escudo", "Frena un poder rival dirigido al equipo."],
    en: ["Escudo", "Stops one rival power aimed at the team."],
  },
  // mesa
  carta_trucha: {
    scope: "mesa",
    power: 2,
    es: ["Carta trucha", "Cada carta repartida puede ser trucha: su dueño ve una cara falsa."],
    en: ["Carta trucha", "Any dealt card may be trucha: its holder sees a fake face."],
  },
  al_reves: {
    scope: "mesa",
    power: 4,
    es: ["Al revés", "Los puntajes se intercambian (ninguno se mueve más de 5)."],
    en: ["Al revés", "The scores swap (none moves more than 5 points)."],
  },
  robin_hood: {
    scope: "mesa",
    power: 2,
    es: ["Robin Hood", "El que va ganando le da hasta 3 puntos al que va perdiendo."],
    en: ["Robin Hood", "The leading team gives up to 3 points to the trailing one."],
  },
  doble_o_nada: {
    scope: "mesa",
    power: 3,
    es: ["Doble o nada", "Los puntos de la próxima mano valen doble."],
    en: ["Doble o nada", "The next mano's points count double."],
  },
  envido_picante: {
    scope: "mesa",
    power: 2,
    es: ["Envido picante", "Envido y real envido valen doble."],
    en: ["Envido picante", "Envido and real envido are worth double."],
  },
  truco_caro: {
    scope: "mesa",
    power: 2,
    es: ["Truco caro", "Cada nivel del truco querido vale uno más."],
    en: ["Truco caro", "Every truco level querido is worth one more."],
  },
  jerarquia_al_reves: {
    scope: "mesa",
    power: 3,
    es: ["Jerarquía al revés", "Los 4 son las mejores cartas y el ancho de espadas la peor."],
    en: ["Jerarquía al revés", "The 4s are the best cards and the ancho de espadas the worst."],
  },
  muerte_subita: {
    scope: "mesa",
    power: 2,
    es: ["Muerte súbita", "Cada mano es una sola ronda; la parda es del mano."],
    en: ["Muerte súbita", "Each mano is a single ronda; a parda goes to the mano."],
  },
  boca_arriba: {
    scope: "mesa",
    power: 2,
    es: ["Boca arriba", "La carta más baja de cada jugador se muestra a toda la mesa."],
    en: ["Boca arriba", "Every player's lowest card is shown to the whole table."],
  },
  silencio: {
    scope: "mesa",
    power: 1,
    es: ["Silencio", "No hay señas."],
    en: ["Silencio", "No señas."],
  },
  flor: {
    scope: "mesa",
    power: 2,
    es: [
      "Flor",
      "Tres cartas del mismo palo suman 3 al repartir y anulan el envido. Mega flor (todo el equipo con flor): 6.",
    ],
    en: [
      "Flor",
      "Three of a suit score 3 at the deal and cancel the envido. Mega flor (the whole team has one): 6.",
    ],
  },
  cuatro_cartas: {
    scope: "mesa",
    power: 2,
    es: ["Cuatro cartas", "Se reparten cuatro cartas; se juegan tres rondas."],
    en: ["Cuatro cartas", "Four cards are dealt; three rondas are played."],
  },
  pasala: {
    scope: "mesa",
    power: 2,
    es: ["Pasala", "Al repartir, cada uno le pasa una carta al de su derecha."],
    en: ["Pasala", "At the deal, everyone passes a card to the player on their right."],
  },
};

/** Words for the challenge every player gets while a carta falsa is in the deck. */
export const DESAFIAR: Pick<Entry, "es" | "en"> = {
  es: ["¡Es falsa!", "Desafiá una carta de un rival. Si no es falsa, suman los rivales."],
  en: ["¡Es falsa!", "Challenge a rival's card. If it isn't fake, the rivals score."],
};

export function modName(id: string, cat: Catalogue = MODIFIERS): string {
  if (id === "desafiar") return DESAFIAR[i18n.locale][0];
  return cat[id]?.[i18n.locale][0] ?? id;
}

export function modText(id: string, cat: Catalogue = MODIFIERS): string {
  if (id === "desafiar") return DESAFIAR[i18n.locale][1];
  return cat[id]?.[i18n.locale][1] ?? "";
}

export function scopeOf(id: string, cat: Catalogue = MODIFIERS): Scope {
  return cat[id]?.scope ?? "jugador";
}

export function powerOf(id: string, cat: Catalogue = MODIFIERS): number {
  return cat[id]?.power ?? 2;
}

/**
 * The power scale, common to rare to legendary: a colour per power, used by markers and by
 * the smoke around cards a power touched.
 */
export const POWER_COLOURS: Record<number, string> = {
  1: "#cbd5e1", // slate: minor
  2: "#34d399", // emerald
  3: "#38bdf8", // sky
  4: "#c084fc", // violet
  5: "#fbbf24", // gold: legendary
};

export function colourOf(power: number): string {
  return POWER_COLOURS[Math.max(1, Math.min(5, Math.round(power)))];
}

/** A card's effect (CardModel.effect, set by the server) → the power that caused it. */
const EFFECT_SOURCE: Record<string, string> = {
  robo: "robo",
  cambio: "cambio",
  comodin: "comodin_negro",
  barajar: "barajar_de_nuevo",
  espia: "espia",
  ancho: "ancho_asegurado",
  oculta: "carta_oculta",
  falsa: "carta_falsa_fuerte",
  pase: "pase_entre_socios",
  pasala: "pasala",
  boca_arriba: "boca_arriba",
};

/** Caught as a fake: red smoke, whatever the power. */
export const EXPOSED_COLOUR = "#f43f5e";

export function effectColour(effect: string): string {
  if (effect === "desenmascarada") return EXPOSED_COLOUR;
  return colourOf(powerOf(EFFECT_SOURCE[effect] ?? ""));
}

/** The modifier behind a card's effect, for its tooltip. */
export function effectSource(effect: string): string | null {
  if (effect === "desenmascarada") return "desafiar";
  return EFFECT_SOURCE[effect] ?? null;
}
