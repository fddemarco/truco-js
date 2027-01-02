/**
 * What an achievement is, for any game (docs/adr/2026-12-26-achievements-are-counted-on-the-phone.md).
 * A game's own are in its `achievements.ts`. Plain Node reads this file and those
 * (scripts/play-achievements.ts), so they import nothing of the app but types.
 */
import type { TableView } from "$lib/table/types";

export type Text = { es: string; en: string };

/** The levels, from the first to the best. */
export const MATERIALS = {
  wood: { es: "Madera", en: "Wood" },
  stone: { es: "Piedra", en: "Stone" },
  bronze: { es: "Bronce", en: "Bronze" },
  silver: { es: "Plata", en: "Silver" },
  gold: { es: "Oro", en: "Gold" },
  diamond: { es: "Diamante", en: "Diamond" },
} as const satisfies Record<string, Text>;
export type Material = keyof typeof MATERIALS;

/** What each level pays, in matchsticks, the first time it is reached
 * (docs/adr/2026-12-28-matchsticks-are-sold-in-packs.md). All of truco's are about three quarters of
 * what everything in the shop costs. */
const PRIZES: Record<Material, number> = {
  wood: 20,
  stone: 40,
  bronze: 80,
  silver: 150,
  gold: 300,
  diamond: 600,
};
const FEAT_PRIZE = 300;
export const prizeOf = ({ material }: Pick<Level, "material">): number =>
  material ? PRIZES[material] : FEAT_PRIZE;

/** The page's sections, in order; their names are `achievements.<group>`. */
export const GROUPS = ["career", "opponents", "feats"] as const;
export type Group = (typeof GROUPS)[number];

export interface Level {
  /** null: a feat, which is done or not. */
  material: Material | null;
  /** The count that reaches it. */
  goal: number;
  /** What the goal is, when it isn't a number to count to. */
  label?: Text;
}

export interface Achievement {
  /** Kept on players' phones and in Google Play: it never changes, nor is used again. */
  id: string;
  group: Group;
  /** Without commas, as every text here: Google Play's file can't have them. */
  name: Text;
  /** What counts, in a phrase that can be followed by a number: "Matches ganados". */
  text: Text;
  /** Its drawing, inside a 64 × 64 medal (medal.ts). */
  glyph: string;
  levels: readonly Level[];
  /** It has no count of its own: it is the lowest of these achievements'. */
  lowestOf?: readonly string[];
}

/** What a finished game adds to one achievement. */
export type Deed =
  | { id: string; add: number }
  /** A mark that is as high as the best one. */
  | { id: string; reach: number }
  /** One more of a kind, which counts only the first time. */
  | { id: string; meet: string };

/** Who played from this device: one person's seats, and the bots it played for the table. */
export interface Player {
  seats: readonly number[];
  /** seat -> the bot's name. */
  bots: Readonly<Record<number, string>>;
}

/** A game's own. `V` is what it has at the end: the table's view, or a one-player game. */
export interface GameAchievements<V = TableView> {
  list: readonly Achievement[];
  /** Its achievements are worth little in Google Play, which has 2000 points for all the games. */
  small?: true;
  /** What counts, over the list, when it isn't just the matches finished. */
  intro?: Text;
  /** What a feat asks for, when it isn't just to happen once. */
  feats?: Text;
  deeds: (view: V, player: Player) => Deed[] | Promise<Deed[]>;
}

/** How many of its levels a count has reached. */
export const reached = (achievement: Achievement, count: number): number =>
  achievement.levels.filter((level) => count >= level.goal).length;

/** A level's name anywhere it needs one: this phone's record, and Google Play's list of ids. */
export const levelKey = (game: string, { id }: Achievement, { material }: Level): string =>
  [game, id, material ?? []].flat().join(".");
