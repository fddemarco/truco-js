/**
 * The story mode's leagues, one against one: who plays each, how good they are and how long its
 * partidos are. Why these numbers: docs/story-mode.md.
 */
import type { Label } from "../bots/roster.ts";
import type { Character } from "../avatar/avatar.ts";
import type { VersionId } from "../setup/variants.ts";

export const TIER_IDS = ["barrial", "provincial", "nacional", "mundial"] as const;
export type TierId = (typeof TIER_IDS)[number];

export interface Rival {
  id: string;
  /** A proper name, the same in every language. */
  name: string;
  character: Character;
  /** Where the partido is played. Its point on the map is in `places.json`. */
  place: Label;
  /** Who plays for them: a key of `botSpec` ($lib/bots/roster). `~50` is a level ($lib/bots/levels). */
  bot: string;
  /** The version of truco played against them; none: the reglamento. */
  version?: VersionId;
}

export interface Tier {
  id: TierId;
  /** The points of a partido, unless the rival's version says otherwise. */
  target: number;
  /** The partidos against each rival: whoever wins most of them wins the match. */
  bestOf: 1 | 3;
  /** In the order the player meets them. The last one is the league's champion. */
  rivals: readonly Rival[];
  /** The minutes the player waits, unless they pay ($lib/story/waits): `trip`, to each rival after
   * the first, and `rest`, until the league starts once another has ended. */
  trip: number;
  rest: number;
  /** What opens once the league is won: more partidos than this against its champion. */
  series: { bestOf: number; target: number };
}

export const TIERS: Record<TierId, Tier> = {
  barrial: {
    id: "barrial",
    target: 15,
    bestOf: 1,
    trip: 1,
    rest: 60,
    rivals: [
      {
        // Roca's other pupil: whichever of the two the player isn't (`meet`).
        id: "pupil",
        name: "Novata",
        character: "novata",
        place: { es: "La plaza", en: "The square" },
        bot: "envidioso",
      },
      {
        id: "chispita",
        name: "Chispita",
        character: "chispita",
        place: { es: "La canchita", en: "The football pitch" },
        bot: "maniac",
      },
      {
        id: "cantera",
        name: "Cantera",
        character: "cantera",
        place: { es: "El club", en: "The club" },
        bot: "deep-32-long~50",
      },
    ],
    series: { bestOf: 3, target: 15 },
  },
  provincial: {
    id: "provincial",
    target: 30,
    bestOf: 1,
    trip: 5,
    rest: 4 * 60,
    rivals: [
      {
        id: "payador",
        name: "Payador",
        character: "payador",
        place: { es: "Madariaga", en: "Madariaga" },
        bot: "envidioso",
      },
      {
        id: "baqueano",
        name: "Baqueano",
        character: "baqueano",
        place: { es: "Sierra de la Ventana", en: "Sierra de la Ventana" },
        bot: "mentiroso~50",
      },
      {
        id: "promesera",
        name: "Promesera",
        character: "promesera",
        place: { es: "Luján", en: "Luján" },
        bot: "sheriff~50",
      },
      {
        id: "escribana",
        name: "Escribana",
        character: "escribana",
        place: { es: "La Plata", en: "La Plata" },
        bot: "deep-32-long~25",
      },
    ],
    series: { bestOf: 3, target: 30 },
  },
  nacional: {
    id: "nacional",
    target: 30,
    bestOf: 3,
    trip: 30,
    rest: 12 * 60,
    rivals: [
      {
        id: "chispa",
        name: "Chispa",
        character: "chispa",
        place: { es: "Mendoza", en: "Mendoza" },
        bot: "sheriff",
        version: "mendocino",
      },
      {
        id: "penumbra",
        name: "Penumbra",
        character: "penumbra",
        place: { es: "Tucumán", en: "Tucumán" },
        bot: "mirror~50",
        version: "tucumano",
      },
      {
        id: "timbera",
        name: "Timbera",
        character: "timbera",
        place: { es: "Córdoba", en: "Córdoba" },
        bot: "remador~50",
        version: "cordobes",
      },
      {
        id: "cometa",
        name: "Cometa",
        character: "cometa",
        place: { es: "Mar del Plata", en: "Mar del Plata" },
        bot: "codicioso~50",
        version: "bonaerense",
      },
      {
        id: "barracuda",
        name: "Barracuda",
        character: "barracuda",
        place: { es: "Ushuaia", en: "Ushuaia" },
        bot: "deep-32-long~10",
      },
    ],
    series: { bestOf: 5, target: 30 },
  },
  mundial: {
    id: "mundial",
    target: 30,
    bestOf: 1,
    trip: 60,
    rest: 24 * 60,
    rivals: [
      {
        id: "fanfarron",
        name: "Fanfarrón",
        character: "fanfarron_mundial",
        place: { es: "Montevideo", en: "Montevideo" },
        bot: "mentiroso",
      },
      {
        id: "maniaca",
        name: "Maníaca",
        character: "maniaca_mundial",
        place: { es: "Río de Janeiro", en: "Rio de Janeiro" },
        bot: "codicioso",
      },
      {
        id: "cazadora",
        name: "Cazadora",
        character: "cazadora_mundial",
        place: { es: "Caracas", en: "Caracas" },
        bot: "remador",
      },
      {
        id: "cabulera",
        name: "Cabulera",
        character: "cabulera_mundial",
        place: { es: "Nápoles", en: "Naples" },
        bot: "scorekeeper",
      },
      {
        id: "sombra",
        name: "Sombra",
        character: "sombra_mundial",
        place: { es: "La Coruña", en: "A Coruña" },
        bot: "zorro",
      },
      {
        id: "calculadora",
        name: "Calculadora",
        character: "calculadora_mundial",
        place: { es: "Helsinki", en: "Helsinki" },
        bot: "odds2-pool-1",
      },
      {
        id: "voltio",
        name: "Voltio",
        character: "voltio_mundial",
        place: { es: "Tokio", en: "Tokyo" },
        bot: "veleta-2",
      },
      {
        id: "tiburon",
        name: "Tiburón",
        character: "tiburon_mundial",
        place: { es: "Sídney", en: "Sydney" },
        bot: "deep-32-long~5",
      },
    ],
    series: { bestOf: 10, target: 30 },
  },
};

/** Who waits at the club once the world champion's series is won: one partido, as many times as
 * the player wants. He is the only one with the whole bot. */
export const ROCA: Rival = {
  id: "roca",
  name: "Roca",
  character: "roca_campeon",
  place: { es: "El club", en: "The club" },
  bot: "deep-32-long",
};
export const FINAL_TARGET = 30;

export const championOf = (tier: Tier): Rival => tier.rivals[tier.rivals.length - 1];

/** Flags are for the Mundial: until then nobody needs to know where anyone is from. */
export const hasFlags = (tier: TierId): boolean => tier === "mundial";

/** The partidos that win a match or a series: more than half. A tenth partido tied at five each
 * is settled with one more, so a best of ten is the first to six. */
export const toWin = (bestOf: number): number => Math.floor(bestOf / 2) + 1;

/** A league as this player finds it: the first rival is the pupil they didn't choose to be. */
export function meet(tier: Tier, hero: "novato" | "novata" | null): Tier {
  if (hero !== "novata") return tier;
  const rivals = tier.rivals.map((rival): Rival =>
    rival.id === "pupil" ? { ...rival, name: "Novato", character: "novato" } : rival,
  );
  return { ...tier, rivals };
}
