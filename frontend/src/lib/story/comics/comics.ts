/**
 * The story's comics: what a chapter is made of. Each one is a list of shots, one picture of
 * 1376 x 768 at a time, with how it comes in, how the camera moves over it, what is said in the
 * box under it and what music there is.
 */
import type { Hero } from "../story.svelte";
import type { TierId } from "../tiers";
import { artUrl } from "$lib/art";
import type { Character } from "$lib/avatar/avatar";
import { CORDOBA, COUNTRY, MARDEL, MENDOZA, TUCUMAN, USHUAIA } from "./country";
import { EQUALS } from "./equals";
import { OPENING } from "./opening";
import { ROAD } from "./road";
import { TEACHER } from "./teacher";
import { TRUTH } from "./truth";
import { WORLD } from "./world";

/** The words over a picture: a canto, a laugh, a score. All of it is in percent of the picture: `x` and `y` are the middle,
 * `size` the height of the letters, so that they stay inside the balloon that is drawn there. */
export interface Words {
  /** Its message is `truco.comic.<comic>.<text>`. */
  text: string;
  as: "caption" | "speech" | "shout";
  x: number;
  y: number;
  width: number;
  size: number;
  /** Another `x` for where the picture's sides are cut. */
  tall?: number;
  /** In degrees. */
  tilt?: number;
  /** Seconds after the picture. */
  late?: number;
}

/** Where the camera is: `x` and `y` go from one edge of the picture (0) to the other (1). */
export interface View {
  x?: number;
  y?: number;
  z: number;
}

export type Enter =
  "fade" | "dark" | "wipe" | "push" | "iris" | "flash" | "halves" | "thirds" | "columns";

export interface Shot {
  id: string;
  /** The picture, `<comic>/<shot>`, if it isn't its own. */
  picture?: string;
  enter: Enter;
  words?: Words[];
  /** From where to where the camera goes. */
  wide?: [View, View];
  /** The same, from side to side, on a screen too narrow for the whole picture. */
  tall: [number, number];
  /** How many seconds that takes. */
  slow?: number;
  shake?: boolean;
  /** Who says each line of the box, null for whoever tells the story: the line is the message
   * `truco.comic.<comic>.<shot>.<n>`, from 0. */
  says?: readonly (Character | null)[];
  /** After what is said, Roca's class for this league (`classes.ts`), over the same picture. */
  teaches?: TierId;
  /** Only these of its questions; none: all of them. */
  asks?: readonly number[];
  /** A recording of the last line. */
  voice?: string;
  /** The piece that starts here and goes round until another does (scripts/music/scores/story.ts),
   * and whether it rains. Neither changes in a shot without `music`. */
  music?: string;
  rain?: boolean;
  /** Only for a shot that says nothing: it goes on by itself after this many milliseconds. */
  hold?: number;
}

/** In the order they are seen. */
const COMICS = {
  opening: OPENING,
  teacher: TEACHER,
  road: ROAD,
  country: COUNTRY,
  mendoza: MENDOZA,
  tucuman: TUCUMAN,
  cordoba: CORDOBA,
  mardel: MARDEL,
  ushuaia: USHUAIA,
  world: WORLD,
  truth: TRUTH,
  equals: EQUALS,
} satisfies Record<string, Shot[]>;
export type ComicId = keyof typeof COMICS;
export const COMIC_IDS = Object.keys(COMICS) as ComicId[];

/** The chapter of each comic, whose title (`truco.comic.chapter.<n>`) is on the curtain that opens
 * it and closes it. A chapter told in several comics opens with the first and closes with the last. */
export const CHAPTERS: Record<ComicId, { n: number; opens?: false; closes?: false }> = {
  opening: { n: 1, closes: false },
  teacher: { n: 1, opens: false },
  road: { n: 2 },
  country: { n: 3, closes: false },
  mendoza: { n: 3, opens: false, closes: false },
  tucuman: { n: 3, opens: false, closes: false },
  cordoba: { n: 3, opens: false, closes: false },
  mardel: { n: 3, opens: false, closes: false },
  ushuaia: { n: 3, opens: false },
  world: { n: 4 },
  truth: { n: 5 },
  equals: { n: 6 },
};
/** The story ends with this one. */
export const LAST_CHAPTER = 6;

export const shotsOf = (comic: ComicId): Shot[] => COMICS[comic];
/** The music of a shot: its own, or what was playing. */
export function musicOf(shots: Shot[], at: number): { music: string | null; rain: boolean } {
  const from = shots.slice(0, at + 1).findLast((shot) => shot.music);
  return {
    music: from ? `/audio/story/${from.music}.ogg` : null,
    rain: !!from?.rain,
  };
}
export const pictureOf = (comic: ComicId, { id, picture = `${comic}/${id}` }: Shot): string =>
  artUrl(`/comics/${picture}.webp`);

/** Who each comic is drawn for: the player is in its pictures. */
export const DRAWN: Record<ComicId, readonly Hero[]> = {
  opening: ["novato"],
  teacher: ["novato"],
  road: ["novato"],
  country: ["novato"],
  mendoza: ["novato"],
  tucuman: ["novato"],
  cordoba: ["novato"],
  mardel: ["novato"],
  ushuaia: ["novato"],
  world: ["novato"],
  truth: ["novato"],
  equals: ["novato"],
};
