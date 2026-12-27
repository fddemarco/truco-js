/**
 * The story mode's leagues, one against one: who plays each, how good they are and how long its
 * partidos are. Why these numbers: docs/story-mode.md.
 */
import type { Character } from "../avatar/avatar.ts";
import type { VersionId } from "../setup/variants.ts";

export const TIER_IDS = ["barrial", "provincial", "nacional", "mundial"] as const;
export type TierId = (typeof TIER_IDS)[number];

export interface Rival {
  id: string;
  /** A proper name, the same in every language. */
  name: string;
  character: Character;
  /** Who plays for them: a key of `botSpec` ($lib/bots/roster). `~15` is 15% of moves at random. */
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
  /** What opens once the league is won: more partidos than this against its champion. */
  series: { bestOf: number; target: number };
}

// TODO: the rivals that aren't drawn yet borrow the face of one who is.
export const TIERS: Record<TierId, Tier> = {
  barrial: {
    id: "barrial",
    target: 15,
    bestOf: 1,
    rivals: [
      { id: "novata", name: "Novata", character: "calculadora", bot: "envidioso" },
      { id: "chispita", name: "Chispita", character: "maniaca", bot: "maniac" },
      { id: "cantera", name: "Cantera", character: "cazadora", bot: "deep-32-long~50" },
    ],
    series: { bestOf: 3, target: 15 },
  },
  provincial: {
    id: "provincial",
    target: 30,
    bestOf: 1,
    rivals: [
      { id: "payador", name: "Payador", character: "fanfarron", bot: "envidioso" },
      { id: "baqueano", name: "Baqueano", character: "sombra", bot: "mentiroso~15" },
      { id: "promesera", name: "Promesera", character: "cabulera", bot: "sheriff~15" },
      { id: "escribana", name: "Escribana", character: "calculadora", bot: "deep-32-long~25" },
    ],
    series: { bestOf: 3, target: 30 },
  },
  nacional: {
    id: "nacional",
    target: 30,
    bestOf: 3,
    rivals: [
      {
        id: "chispa",
        name: "Chispa",
        character: "voltio",
        bot: "sheriff",
        version: "mendocino",
      },
      {
        id: "penumbra",
        name: "Penumbra",
        character: "sombra",
        bot: "mirror~10",
        version: "tucumano",
      },
      {
        id: "timbera",
        name: "Timbera",
        character: "maniaca",
        bot: "remador~10",
        version: "cordobes",
      },
      {
        id: "cometa",
        name: "Cometa",
        character: "cazadora",
        bot: "codicioso~10",
        version: "bonaerense",
      },
      { id: "barracuda", name: "Barracuda", character: "tiburon", bot: "deep-32-long~10" },
    ],
    series: { bestOf: 5, target: 30 },
  },
  mundial: {
    id: "mundial",
    target: 30,
    bestOf: 1,
    rivals: [
      { id: "fanfarron", name: "Fanfarrón", character: "fanfarron", bot: "mentiroso" },
      { id: "maniaca", name: "Maníaca", character: "maniaca", bot: "codicioso" },
      { id: "cazadora", name: "Cazadora", character: "cazadora", bot: "remador" },
      { id: "cabulera", name: "Cabulera", character: "cabulera", bot: "scorekeeper" },
      { id: "sombra", name: "Sombra", character: "sombra", bot: "zorro" },
      { id: "calculadora", name: "Calculadora", character: "calculadora", bot: "odds2-pool-1" },
      { id: "voltio", name: "Voltio", character: "voltio", bot: "veleta-2" },
      { id: "tiburon", name: "Tiburón", character: "tiburon", bot: "deep-32-long~5" },
    ],
    series: { bestOf: 10, target: 30 },
  },
};

export const championOf = (tier: Tier): Rival => tier.rivals[tier.rivals.length - 1];

/** The partidos that win a match or a series: more than half. A tenth partido tied at five each
 * is settled with one more, so a best of ten is the first to six. */
export const toWin = (bestOf: number): number => Math.floor(bestOf / 2) + 1;
