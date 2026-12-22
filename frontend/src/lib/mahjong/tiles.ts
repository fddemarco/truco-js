/**
 * The mahjong set (M1): 144 tiles, 42 different faces. Three suits of nine numbers, the winds
 * and the dragons four times each, and four flowers and four seasons, one of each.
 *
 * A face is a short id, which also names its image (scripts/mahjong-tiles.mjs draws them).
 */
import type { Locale } from "$lib/i18n.svelte";

export type Face = string;

const numbers = (suit: string) => Array.from({ length: 9 }, (_, i) => `${suit}${i + 1}`);

/** The faces there are four of (M1.1, M1.2). */
export const FOUR_OF: readonly Face[] = [
  ...numbers("d"),
  ...numbers("b"),
  ...numbers("c"),
  ...["we", "ws", "ww", "wn"],
  ...["dr", "dg", "dw"],
];
export const FLOWERS: readonly Face[] = ["f1", "f2", "f3", "f4"];
export const SEASONS: readonly Face[] = ["s1", "s2", "s3", "s4"];
export const FACES: readonly Face[] = [...FOUR_OF, ...FLOWERS, ...SEASONS];

/** What a face pairs with: itself, or any flower with any flower, any season with any (M2.2). */
export const groupOf = (face: Face): string =>
  face[0] === "f" ? "flower" : face[0] === "s" ? "season" : face;

export const matches = (a: Face, b: Face): boolean => groupOf(a) === groupOf(b);

/** The whole set. */
export const fullSet = (): Face[] => [
  ...FOUR_OF.flatMap((f) => [f, f, f, f]),
  ...FLOWERS,
  ...SEASONS,
];

/** A face's image. The west wind's letter is O in Spanish and W in English. */
export const faceSrc = (face: Face, locale: Locale): string =>
  `/mahjong/${face === "ww" && locale === "en" ? "ww-en" : face}.svg`;

let images: HTMLImageElement[] = [];
/** Fetches every face ahead of time and holds them, so no tile is ever dealt blank. */
export function preloadFaces(locale: Locale): void {
  if (typeof Image === "undefined" || images.length) return;
  images = FACES.map((face) => {
    const image = new Image();
    image.src = faceSrc(face, locale);
    return image;
  });
}

const SUITS: Record<Locale, Record<string, string>> = {
  es: { d: "círculos", b: "bambúes", c: "caracteres" },
  en: { d: "dots", b: "bamboos", c: "characters" },
};
const NAMES: Record<Locale, Record<Face, string>> = {
  es: {
    we: "viento este",
    ws: "viento sur",
    ww: "viento oeste",
    wn: "viento norte",
    dr: "dragón rojo",
    dg: "dragón verde",
    dw: "dragón blanco",
    f1: "flor de ciruelo",
    f2: "orquídea",
    f3: "crisantemo",
    f4: "bambú en flor",
    s1: "primavera",
    s2: "verano",
    s3: "otoño",
    s4: "invierno",
  },
  en: {
    we: "east wind",
    ws: "south wind",
    ww: "west wind",
    wn: "north wind",
    dr: "red dragon",
    dg: "green dragon",
    dw: "white dragon",
    f1: "plum blossom",
    f2: "orchid",
    f3: "chrysanthemum",
    f4: "flowering bamboo",
    s1: "spring",
    s2: "summer",
    s3: "autumn",
    s4: "winter",
  },
};

/** A face in words: "5 de círculos", "red dragon". */
export function faceName(face: Face, locale: Locale): string {
  const suit = /^[dbc]\d$/.test(face) ? SUITS[locale][face[0]] : null;
  if (suit) return `${face[1]} ${locale === "es" ? "de" : "of"} ${suit}`;
  return NAMES[locale][face];
}
