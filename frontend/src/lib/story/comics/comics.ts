/**
 * The story's comics: what a chapter is made of. Each one is a list of shots, one picture of
 * 1376 x 768 at a time, with how it comes in, how the camera moves over it and what is said.
 */
import type { Hero } from "../story.svelte";
import { artUrl } from "$lib/art";
import { OPENING } from "./opening";

/** The words over a picture. All of it is in percent of the picture: `x` and `y` are the middle,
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

export type Enter = "fade" | "dark" | "wipe" | "push" | "iris" | "flash" | "halves" | "thirds";

export interface Shot {
  id: string;
  enter: Enter;
  words?: Words[];
  /** From where to where the camera goes. */
  wide?: [View, View];
  /** The same, from side to side, on a screen too narrow for the whole picture. */
  tall: [number, number];
  /** How many seconds that takes. */
  slow?: number;
  shake?: boolean;
  /** Goes on by itself after this many milliseconds. Without it, it waits for a tap. */
  hold?: number;
}

const COMICS = { opening: OPENING } satisfies Record<string, Shot[]>;
export type ComicId = keyof typeof COMICS;
export const COMIC_IDS = Object.keys(COMICS) as ComicId[];

export const shotsOf = (comic: ComicId): Shot[] => COMICS[comic];
export const pictureOf = (comic: ComicId, { id }: Shot): string =>
  artUrl(`/comics/${comic}/${id}.webp`);

/** Who each comic is drawn for: the player is in its pictures. */
export const DRAWN: Record<ComicId, readonly Hero[]> = { opening: ["novato"] };
