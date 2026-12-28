/**
 * Seat avatars with señas (reglamento Anexo C), drawn as raster sprites: one image per
 * character and variant in `static/avatars/<character>/<variant>.webp`. The art is made from
 * the prompts in `docs/art-prompts.md` and imported with `pnpm import-art`.
 *
 * Right and left are the signaller's (C.1): their right side is the viewer's left.
 * Seña and spot values match the backend's `Sena` and `BodySpot` enums.
 */

// Relative, not $lib: plain Node (`pnpm import-art`) imports this module.
import { artUrl } from "../art.ts";
import { SKIN_CHARACTERS, type SkinCharacter } from "./skins.ts";
import { STORY_CAST, STORY_CHARACTERS, type StoryCharacter } from "./storyCast.ts";

export type Sena =
  "sena_01" | "sena_02" | "sena_03" | "sena_04" | "sena_05" | "sena_06" | "sena_07" | "sena_12";

export type BodySpot =
  | "cejas"
  | "ojo_derecho"
  | "comisura_derecha"
  | "comisura_izquierda"
  | "labio_inferior"
  | "labios"
  | "boca"
  | "nariz";

/** Where each gesture is made (Anexo C.2). There is no 08–11 (C.3). */
export const SPOTS: Record<Sena, BodySpot[]> = {
  sena_01: ["cejas"],
  sena_02: ["ojo_derecho"],
  sena_03: ["comisura_derecha"],
  sena_04: ["comisura_izquierda"],
  sena_05: ["labio_inferior"],
  sena_06: ["labios"],
  sena_07: ["boca"],
  sena_12: ["nariz"],
};

export const SENAS = Object.keys(SPOTS) as Sena[];

/** What each seña means (Anexo C.2). Card names are game terms: Spanish in every locale. */
export const SENA_NAMES: Record<Sena, string> = {
  sena_01: "Ancho de espadas",
  sena_02: "Ancho de bastos",
  sena_03: "Siete de espadas",
  sena_04: "Siete de oros",
  sena_05: "Un tres",
  sena_06: "Un dos",
  sena_07: "Ancho falso (1 de copas u oros)",
  sena_12: "Buen envido",
};

/** The ten characters everybody has; seat i defaults to the i-th (see `docs/art-prompts.md`). */
export const CHARACTERS = [
  "tiburon",
  "maniaca",
  "roca",
  "novato",
  "calculadora",
  "fanfarron",
  "cabulera",
  "sombra",
  "cazadora",
  "voltio",
] as const;

export type FreeCharacter = (typeof CHARACTERS)[number];
export type Character = FreeCharacter | StoryCharacter | SkinCharacter;

const OWN_NAMES: Record<FreeCharacter, string> = {
  tiburon: "Tiburón",
  maniaca: "Maníaca",
  roca: "Roca",
  novato: "Novato",
  calculadora: "Calculadora",
  fanfarron: "Fanfarrón",
  cabulera: "Cabulera",
  sombra: "Sombra",
  cazadora: "Cazadora",
  voltio: "Voltio",
};
/** Display names: proper names, the same in every language (match the backend's). */
export const CHARACTER_NAMES: Record<Character, string> = {
  ...OWN_NAMES,
  ...STORY_CAST,
  ...(Object.fromEntries(
    SKIN_CHARACTERS.map((c) => [c, OWN_NAMES[c.split("_")[0] as FreeCharacter]]),
  ) as Record<SkinCharacter, string>),
};

/** Where each one is from, by the country's ISO code ($lib/avatar/Flag). */
export const COUNTRIES = ["ar", "br", "es", "fi", "it", "jp", "uy", "ve"] as const;
export type Country = (typeof COUNTRIES)[number];
export const CHARACTER_COUNTRIES: Record<FreeCharacter, Country> = {
  tiburon: "ar",
  maniaca: "br",
  roca: "ar",
  novato: "ar",
  calculadora: "fi",
  fanfarron: "uy",
  cabulera: "it",
  sombra: "es",
  cazadora: "ve",
  voltio: "jp",
};

/** The ones who were in the app before the story; its own rivals are all Argentine. */
export const countryOf = (character: Character): Country =>
  (CHARACTER_COUNTRIES as Partial<Record<Character, Country>>)[wearerOf(character)] ?? "ar";

export function isCharacter(value: unknown): value is Character {
  return typeof value === "string" && Object.hasOwn(CHARACTER_NAMES, value);
}

/** The ids that are gone, and who took their place. The backend has the same (`characters.py`). */
const RETIRED: Record<string, Character> = { novato_inicio: "novato", novata_inicio: "novata" };

/** A stored avatar, by the id it has now; null if it isn't one. */
export function readCharacter(value: unknown): Character | null {
  if (isCharacter(value)) return value;
  return typeof value === "string" && Object.hasOwn(RETIRED, value) ? RETIRED[value] : null;
}

/** Every image name a character has: `base` and one per seña. 9 in total. */
export const VARIANTS: string[] = ["base", ...SENAS];

/** The character for a seat index (wraps around). */
export function characterFor(seat: number): Character {
  return CHARACTERS[((seat % CHARACTERS.length) + CHARACTERS.length) % CHARACTERS.length];
}

/** The variant name for a seña. Throws if `spot` is not where the seña is made. */
export function variantFor(sena?: Sena, spot?: BodySpot): string {
  if (!sena) return "base";
  if (spot && !SPOTS[sena].includes(spot)) {
    throw new Error(`${sena} is not made on the ${spot}`);
  }
  return sena;
}

export function avatarSrc(character: Character, sena?: Sena, spot?: BodySpot): string {
  return artUrl(`/avatars/${character}/${variantFor(sena, spot)}.webp`);
}

/** The full character (not cropped to the head frame), for choosing an avatar. */
export function avatarPortrait(character: Character): string {
  return artUrl(`/avatars/${character}/portrait.webp`);
}

/** All of a character's images, for preloading so a short seña never flashes blank. */
export function avatarVariants(character: Character): string[] {
  return VARIANTS.map((v) => artUrl(`/avatars/${character}/${v}.webp`));
}

/** Whoever wears these clothes: `novato` for `novato_barrial`, and anyone else is themselves. */
export const wearerOf = (character: Character): Character => character.split("_")[0] as Character;

/** The clothes an avatar can win, without its own. */
export const clothesOf = (wearer: Character): StoryCharacter[] =>
  STORY_CHARACTERS.filter((c) => c !== wearer && wearerOf(c) === wearer);

/** What the shop sells for an avatar. */
export const skinsOf = (wearer: Character): SkinCharacter[] =>
  SKIN_CHARACTERS.filter((c) => wearerOf(c) === wearer);

const SOLD: ReadonlySet<string> = new Set(SKIN_CHARACTERS);
export const isSkin = (character: Character): character is SkinCharacter => SOLD.has(character);
