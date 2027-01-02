/**
 * The story mode's leagues, one against one: who plays each, how good they are and how long its
 * matches are. Why these numbers: docs/story-mode.md.
 */
import type { Label } from "../bots/roster.ts";
import type { Character } from "../avatar/avatar.ts";
import type { VersionId } from "../setup/variants.ts";

export const TIER_IDS = ["neighborhood", "provincial", "national", "world"] as const;
export type TierId = (typeof TIER_IDS)[number];

/** What a rival's face gives away ($lib/story/tells): in how many hands a signal slips, and how many of
 * those are true. */
export interface TellChances {
  chance: number;
  truth: number;
  /** How long it stays on their face: less in each league. */
  ms: number;
}

export interface Rival {
  id: string;
  /** Who they are, and what they are called ($lib/avatar/names). */
  character: Character;
  /** The flower of their land that they are called after: the National's five Flores. */
  flower?: Label;
  /** Where the match is played. Its point on the map is in `places.json`. */
  place: Label;
  /** Who plays for them: a key of `botSpec` ($lib/bots/roster). `~50` is a level ($lib/bots/levels). */
  bot: string;
  /** The version of truco played against them; none: the rulebook. */
  version?: VersionId;
  /** Their own tells, instead of their league's. */
  tells?: TellChances;
  /** Makes the player's signals back at them. */
  mirrors?: boolean;
}

export interface Tier {
  id: TierId;
  /** The points of a match, unless the rival's version says otherwise. */
  target: number;
  /** The times everyone plays everyone: every rival once, and then all of them again. */
  legs: 1 | 2;
  /** The matches of a match: whoever wins most of them wins it. */
  bestOf: 1 | 3 | 5;
  /** What its rivals' faces give away. */
  tells: TellChances;
  /** In the order the player meets them, the hardest last. */
  rivals: readonly Rival[];
  /** What each match's version of truco is drawn from (`versionFor`), instead of the rival's. */
  versions?: readonly VersionId[];
  /** The minutes the player waits, unless they pay ($lib/story/waits): `trip`, to each rival after
   * the first, and `rest`, until the league starts once another has ended. */
  trip: number;
  rest: number;
  /** What opens once the league is won, where there is a champion to challenge: the last rival. */
  series?: { bestOf: number; target: number };
}

/** The two best give nothing away: seven of each eight of their signals are false. */
const STONE_FACE: TellChances = { chance: 0.15, truth: 0.125, ms: 500 };

export const TIERS: Record<TierId, Tier> = {
  neighborhood: {
    id: "neighborhood",
    target: 15,
    legs: 2,
    bestOf: 1,
    trip: 1,
    rest: 60,
    tells: { chance: 0.3, truth: 1, ms: 1000 },
    rivals: [
      {
        // Rock's other pupil: whichever of the two the player isn't (`meet`).
        id: "pupil",
        character: "novice",
        place: { es: "La plaza", en: "The square" },
        bot: "envido-lover",
      },
      {
        id: "sparkle",
        character: "sparkle",
        place: { es: "La canchita", en: "The football pitch" },
        bot: "maniac",
      },
      {
        id: "quarry",
        character: "quarry",
        place: { es: "El club", en: "The club" },
        bot: "deep-32-long~50",
      },
    ],
  },
  provincial: {
    id: "provincial",
    target: 30,
    legs: 2,
    bestOf: 1,
    trip: 5,
    rest: 4 * 60,
    tells: { chance: 0.2, truth: 0.75, ms: 850 },
    rivals: [
      {
        id: "minstrel",
        character: "minstrel",
        place: { es: "Madariaga", en: "Madariaga" },
        bot: "envido-lover",
      },
      {
        id: "scout",
        character: "scout",
        place: { es: "Sierra de la Ventana", en: "Sierra de la Ventana" },
        bot: "bluffer~50",
      },
      {
        id: "pilgrim",
        character: "pilgrim",
        place: { es: "Luján", en: "Luján" },
        bot: "sheriff~50",
      },
      {
        id: "notary",
        character: "notary",
        place: { es: "La Plata", en: "La Plata" },
        bot: "deep-32-long~25",
      },
    ],
  },
  national: {
    id: "national",
    target: 30,
    legs: 1,
    bestOf: 5,
    trip: 30,
    rest: 12 * 60,
    tells: { chance: 0.15, truth: 0.5, ms: 650 },
    rivals: [
      {
        id: "spark",
        character: "spark",
        flower: { es: "la Jarilla de Mendoza", en: "the Jarilla of Mendoza" },
        place: { es: "Mendoza", en: "Mendoza" },
        bot: "sheriff",
        version: "mendocino",
      },
      {
        id: "penumbra",
        character: "penumbra",
        flower: { es: "el Lapacho de Tucumán", en: "the Lapacho of Tucumán" },
        place: { es: "Tucumán", en: "Tucumán" },
        bot: "mirror~50",
        version: "tucumano",
      },
      {
        id: "gambler",
        character: "gambler",
        flower: { es: "la Peperina de Córdoba", en: "the Peperina of Córdoba" },
        place: { es: "Córdoba", en: "Córdoba" },
        bot: "comeback~50",
        version: "cordobes",
      },
      {
        id: "comet",
        character: "comet",
        flower: { es: "la Margarita de las Dunas", en: "the Daisy of the Dunes" },
        place: { es: "Mar del Plata", en: "Mar del Plata" },
        bot: "greedy~50",
        version: "bonaerense",
      },
      {
        id: "barracuda",
        character: "barracuda",
        flower: { es: "el Notro de Tierra del Fuego", en: "the Notro of Tierra del Fuego" },
        place: { es: "Ushuaia", en: "Ushuaia" },
        bot: "deep-32-long~10",
      },
    ],
  },
  world: {
    id: "world",
    target: 30,
    legs: 2,
    bestOf: 1,
    versions: ["rulebook", "mendocino", "tucumano", "cordobes", "bonaerense"],
    trip: 60,
    rest: 24 * 60,
    tells: { chance: 0.15, truth: 0.25, ms: 500 },
    rivals: [
      {
        id: "braggart",
        character: "braggart_world",
        place: { es: "Montevideo", en: "Montevideo" },
        bot: "bluffer",
      },
      {
        id: "maniac",
        character: "maniac_world",
        place: { es: "Río de Janeiro", en: "Rio de Janeiro" },
        bot: "greedy",
      },
      {
        id: "huntress",
        character: "huntress_world",
        place: { es: "Caracas", en: "Caracas" },
        bot: "comeback",
      },
      {
        id: "mystic",
        character: "mystic_world",
        place: { es: "Nápoles", en: "Naples" },
        bot: "scorekeeper",
      },
      {
        id: "shadow",
        character: "shadow_world",
        place: { es: "La Coruña", en: "A Coruña" },
        bot: "fox",
      },
      {
        id: "calculator",
        character: "calculator_world",
        place: { es: "Helsinki", en: "Helsinki" },
        bot: "odds2-pool-1",
      },
      {
        id: "volt",
        character: "volt_world",
        place: { es: "Tokio", en: "Tokyo" },
        bot: "weathervane-2",
      },
      {
        id: "shark",
        character: "shark_world",
        place: { es: "Sídney", en: "Sydney" },
        bot: "deep-32-long~5",
        tells: STONE_FACE,
      },
    ],
    series: { bestOf: 10, target: 30 },
  },
};

/** What the face of a bot gives away outside the story: as the league its level is of
 * (`deep-32-long~25`, `team:champion~25`; $lib/bots/levels). One with no level is at its best. */
export function tellsOf(bot: string): TellChances {
  const league: Record<string, TierId> = { 50: "neighborhood", 25: "provincial", 10: "national" };
  return TIERS[league[bot.split("~")[1]] ?? "world"].tells;
}

/** Who waits at the club once the world champion's series is won: one match, as many times as
 * the player wants. He is the only one with the whole bot. */
export const ROCK: Rival = {
  id: "rock",
  character: "rock_champion",
  place: { es: "El club", en: "The club" },
  bot: "deep-32-long",
  tells: STONE_FACE,
  mirrors: true,
};
export const FINAL_TARGET = 30;

/** Who is challenged to a series once the league is won; null where nobody is. */
export const championOf = (tier: Tier): Rival | null =>
  tier.series ? tier.rivals[tier.rivals.length - 1] : null;

/** Flags are for the World: until then nobody needs to know where anyone is from. */
export const hasFlags = (tier: TierId): boolean => tier === "world";

/** The matches that win a match or a series: more than half. A tenth match tied at five each
 * is settled with one more, so a best of ten is the first to six. */
export const toWin = (bestOf: number): number => Math.floor(bestOf / 2) + 1;

/** A league as this player finds it: the first rival is the pupil they didn't choose to be. */
export function meet(tier: Tier, hero: "rookie" | "novice" | null): Tier {
  if (hero !== "novice") return tier;
  const rivals = tier.rivals.map((rival): Rival =>
    rival.id === "pupil" ? { ...rival, character: "rookie" } : rival,
  );
  return { ...tier, rivals };
}
