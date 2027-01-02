/**
 * Seat avatars with signals (rulebook Annex C), drawn as raster sprites: one image per
 * character and variant in `static/avatars/<character>/<variant>.webp`. The art is made from
 * the prompts in `docs/art-prompts.md` and imported with `pnpm import-art`.
 *
 * Right and left are the signaller's (C.1): their right side is the viewer's left.
 * Signal and spot values match the backend's `Signal` and `BodySpot` enums.
 */

// Relative, not $lib: plain Node (`pnpm import-art`) imports this module.
import { artUrl } from "../art.ts";
import { SKIN_CHARACTERS, type SkinCharacter } from "./skins.ts";
import { STORY_CAST, STORY_CHARACTERS, type StoryCharacter } from "./storyCast.ts";

export type Signal =
  | "signal_01"
  | "signal_02"
  | "signal_03"
  | "signal_04"
  | "signal_05"
  | "signal_06"
  | "signal_07"
  | "signal_12";

export type BodySpot =
  | "eyebrows"
  | "right_eye"
  | "right_mouth_corner"
  | "left_mouth_corner"
  | "lower_lip"
  | "lips"
  | "mouth"
  | "nose";

/** Where each gesture is made (Annex C.2). There is no 08–11 (C.3). */
export const SPOTS: Record<Signal, BodySpot[]> = {
  signal_01: ["eyebrows"],
  signal_02: ["right_eye"],
  signal_03: ["right_mouth_corner"],
  signal_04: ["left_mouth_corner"],
  signal_05: ["lower_lip"],
  signal_06: ["lips"],
  signal_07: ["mouth"],
  signal_12: ["nose"],
};

export const SIGNALS = Object.keys(SPOTS) as Signal[];

/** What each signal means (Annex C.2), in each language. */
export const SIGNAL_LABELS: Record<Signal, { es: string; en: string }> = {
  signal_01: { es: "Ancho de espadas", en: "Ancho of swords" },
  signal_02: { es: "Ancho de bastos", en: "Ancho of clubs" },
  signal_03: { es: "Siete de espadas", en: "Seven of swords" },
  signal_04: { es: "Siete de oros", en: "Seven of coins" },
  signal_05: { es: "Un tres", en: "A three" },
  signal_06: { es: "Un dos", en: "A two" },
  signal_07: { es: "Ancho falso (1 de copas u oros)", en: "False ancho (1 of cups or coins)" },
  signal_12: { es: "Buen envido", en: "Good envido" },
};

/** The ten characters everybody has; seat i defaults to the i-th (see `docs/art-prompts.md`). */
export const CHARACTERS = [
  "shark",
  "maniac",
  "rock",
  "rookie",
  "calculator",
  "braggart",
  "mystic",
  "shadow",
  "huntress",
  "volt",
] as const;

export type FreeCharacter = (typeof CHARACTERS)[number];
export type Character = FreeCharacter | StoryCharacter | SkinCharacter;

const OWN_NAMES: Record<FreeCharacter, { es: string; en: string }> = {
  shark: { es: "Tiburón", en: "Shark" },
  maniac: { es: "Maníaca", en: "Maniac" },
  rock: { es: "Roca", en: "Rock" },
  rookie: { es: "Novato", en: "Rookie" },
  calculator: { es: "Calculadora", en: "Calculator" },
  braggart: { es: "Fanfarrón", en: "Braggart" },
  mystic: { es: "Cabulera", en: "Mystic" },
  shadow: { es: "Sombra", en: "Shadow" },
  huntress: { es: "Cazadora", en: "Huntress" },
  volt: { es: "Voltio", en: "Volt" },
};
/** Display names, in each language ($lib/avatar/names reads the player's). The English ones match the backend's. */
export const CHARACTER_LABELS: Record<Character, { es: string; en: string }> = {
  ...OWN_NAMES,
  ...STORY_CAST,
  ...(Object.fromEntries(
    SKIN_CHARACTERS.map((c) => [c, OWN_NAMES[c.split("_")[0] as FreeCharacter]]),
  ) as Record<SkinCharacter, { es: string; en: string }>),
};

/** Where each one is from, by the country's ISO code ($lib/avatar/Flag). */
export const COUNTRIES = ["ar", "br", "es", "fi", "it", "jp", "uy", "ve"] as const;
export type Country = (typeof COUNTRIES)[number];
export const CHARACTER_COUNTRIES: Record<FreeCharacter, Country> = {
  shark: "ar",
  maniac: "br",
  rock: "ar",
  rookie: "ar",
  calculator: "fi",
  braggart: "uy",
  mystic: "it",
  shadow: "es",
  huntress: "ve",
  volt: "jp",
};

/** The ones who were in the app before the story; its own rivals are all Argentine. */
export const countryOf = (character: Character): Country =>
  (CHARACTER_COUNTRIES as Partial<Record<Character, Country>>)[wearerOf(character)] ?? "ar";

export function isCharacter(value: unknown): value is Character {
  return typeof value === "string" && Object.hasOwn(CHARACTER_LABELS, value);
}

/** The ids that are gone, and who took their place. The backend has the same (`characters.py`). */
const RETIRED: Record<string, Character> = { rookie_inicio: "rookie", novice_inicio: "novice" };

/** A stored avatar, by the id it has now; null if it isn't one. */
export function readCharacter(value: unknown): Character | null {
  if (isCharacter(value)) return value;
  return typeof value === "string" && Object.hasOwn(RETIRED, value) ? RETIRED[value] : null;
}

/** Every image name a character has: `base` and one per signal. 9 in total. */
export const VARIANTS: string[] = ["base", ...SIGNALS];

/** The character for a seat index (wraps around). */
export function characterFor(seat: number): Character {
  return CHARACTERS[((seat % CHARACTERS.length) + CHARACTERS.length) % CHARACTERS.length];
}

/** The variant name for a signal. Throws if `spot` is not where the signal is made. */
export function variantFor(signal?: Signal, spot?: BodySpot): string {
  if (!signal) return "base";
  if (spot && !SPOTS[signal].includes(spot)) {
    throw new Error(`${signal} is not made on the ${spot}`);
  }
  return signal;
}

export function avatarSrc(character: Character, signal?: Signal, spot?: BodySpot): string {
  return artUrl(`/avatars/${character}/${variantFor(signal, spot)}.webp`);
}

/** The full character (not cropped to the head frame), for choosing an avatar. */
export function avatarPortrait(character: Character): string {
  return artUrl(`/avatars/${character}/portrait.webp`);
}

/** All of a character's images, for preloading so a short signal never flashes blank. */
export function avatarVariants(character: Character): string[] {
  return VARIANTS.map((v) => artUrl(`/avatars/${character}/${v}.webp`));
}

/** Whoever wears these clothes: `rookie` for `rookie_neighborhood`, and anyone else is themselves. */
export const wearerOf = (character: Character): Character => character.split("_")[0] as Character;

/** The clothes an avatar can win, without its own. */
export const clothesOf = (wearer: Character): StoryCharacter[] =>
  STORY_CHARACTERS.filter((c) => c !== wearer && wearerOf(c) === wearer);

/** What the shop sells for an avatar. */
export const skinsOf = (wearer: Character): SkinCharacter[] =>
  SKIN_CHARACTERS.filter((c) => wearerOf(c) === wearer);

const SOLD: ReadonlySet<string> = new Set(SKIN_CHARACTERS);
export const isSkin = (character: Character): character is SkinCharacter => SOLD.has(character);
