/**
 * The avatars a player can choose from, and the ones still to win in the story, for whatever shows
 * them: the profile and the picker of a table's seats.
 */
import {
  CHARACTERS,
  clothesOf,
  wearerOf,
  type Character,
  type FreeCharacter,
} from "$lib/avatar/avatar";
import { STORY_CHARACTERS, type StoryCharacter } from "$lib/avatar/storyCast";
import { flags } from "$lib/flags";
import { SECRET } from "./prizes";
import { isWon } from "./story.svelte";

const RIVALS = STORY_CHARACTERS.filter((c) => c === wearerOf(c));

/** The end of the story isn't told: its avatar is a question mark until it is won, or in use. */
export const isHidden = (c: Character, inUse: Character | null): boolean =>
  c === SECRET && c !== inUse && !isWon(c);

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

/** An avatar's own look and the clothes there are for it, won or not; none if there is only one. */
export const looksWith = (who: Character, inUse: Character | null): Character[] => {
  if (!flags.story) return [];
  const wearer = wearerOf(who);
  const clothes = clothesOf(wearer).filter((c) => !isHidden(c, inUse));
  return clothes.length ? [wearer, ...clothes] : [];
};
