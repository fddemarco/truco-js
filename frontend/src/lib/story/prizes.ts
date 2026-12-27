/**
 * What the story gives: a league won, its rivals and what the two pupils wear from then on, and
 * the series against its champion, the champion. In the Mundial, where the cast is everybody's
 * already, it is their clothes. They can be worn in every game.
 * Beating Roca at the end gives him as he was, and nothing says so before (`SECRET`).
 */
import type { Character } from "$lib/avatar/avatar";
import { championOf, TIER_IDS, TIERS, type TierId } from "./tiers";

/** The avatars a league gives, without its champion's. */
export function leaguePrizes(id: TierId): Character[] {
  const rivals = TIERS[id].rivals.slice(0, -1).filter((rival) => rival.id !== "pupil");
  const first: Character[] = ["novata", "novato_inicio", "novata_inicio"];
  return [
    ...(id === TIER_IDS[0] ? first : []),
    ...rivals.map((rival) => rival.character),
    `novato_${id}`,
    `novata_${id}`,
  ];
}

/** What only the end of the story gives. */
export const SECRET: Character = "roca_campeon";

export interface Prize {
  tier: TierId;
  /** Whether it takes the champion's series, and not only the league. */
  champion: boolean;
}

const PRIZES = new Map<Character, Prize>(
  TIER_IDS.flatMap((tier) => [
    ...leaguePrizes(tier).map((c): [Character, Prize] => [c, { tier, champion: false }]),
    [championOf(TIERS[tier]).character, { tier, champion: true }] as [Character, Prize],
  ]),
);

/** How an avatar is won; null for the ones everybody has, and for the secret one. */
export const prizeOf = (character: Character): Prize | null => PRIZES.get(character) ?? null;
