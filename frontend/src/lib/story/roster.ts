/**
 * The avatars a player can choose from, the ones still to win in the story and the skins there are
 * to buy, for whatever shows them: the profile and the picker of a table's seats.
 */
import {
  CHARACTERS,
  clothesOf,
  isSkin,
  skinsOf,
  wearerOf,
  type Character,
  type FreeCharacter,
} from "$lib/avatar/avatar";
import { STORY_CHARACTERS, type StoryCharacter } from "$lib/avatar/storyCast";
import { flags } from "$lib/flags";
import { itemOfSkin } from "$lib/shop/items";
import { has } from "$lib/shop/purse.svelte";
import { prizeOf, SECRET } from "./prizes";
import { isWon } from "./story.svelte";

const RIVALS = STORY_CHARACTERS.filter((c) => c === wearerOf(c));

/** Whether this player can wear it: it is everybody's, or they won it, or they bought it. */
export const isMine = (c: Character): boolean => (isSkin(c) ? has(itemOfSkin(c)) : isWon(c));

/** The end of the story has not even its shape shown: its avatar is a question mark until it is won, or in use. */
export const isHidden = (c: Character, inUse: Character | null): boolean =>
  c === SECRET && c !== inUse && !isWon(c);

/** What the story gives isn't shown until it is won, or in use: only its shape, and "???". */
export const isUntold = (c: Character, inUse: Character | null): boolean =>
  (c === SECRET || prizeOf(c) !== null) && c !== inUse && !isWon(c);

/** The avatars that can be chosen. One already in use stays wherever the story is off. */
export const mineWith = (inUse: Character | null): (FreeCharacter | StoryCharacter)[] => [
  ...CHARACTERS,
  ...RIVALS.filter((c) => (inUse && c === wearerOf(inUse)) || (flags.story && isWon(c))),
];

/** The ones still to win, the secret one last. */
export const toWinWith = (inUse: Character | null): Character[] => {
  if (!flags.story) return [];
  const mine = mineWith(inUse);
  return [
    ...RIVALS.filter((c) => !mine.includes(c)),
    ...[SECRET].filter((c) => isHidden(c, inUse)),
  ];
};

/** An avatar's own look, the clothes the story gives it and the shop's, theirs or not; none if
 * there is only one. */
export const looksWith = (who: Character, inUse: Character | null): Character[] => {
  const wearer = wearerOf(who);
  const clothes = [
    ...(flags.shop ? skinsOf(wearer) : []),
    ...(flags.story ? clothesOf(wearer).filter((c) => !isHidden(c, inUse)) : []),
  ];
  return clothes.length ? [wearer, ...clothes] : [];
};
