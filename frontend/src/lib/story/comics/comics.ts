/**
 * The story is told with comics: full pages of drawings (`tools/art/comic.py`) and a few words over
 * them, which are here because they change with the language. `layout.json` is written by that
 * script: where each drawing goes on its page of 900 x 1600.
 */
import { artUrl } from "$lib/art";
import type { Hero } from "../story.svelte";
import layout from "./layout.json";

export const PAGE = { width: 900, height: 1600 };

/** What is said over a drawing. `x` and `y` are the middle, and `width` the most it takes, all in
 * the drawing's page. */
export interface Words {
  /** Its message is `truco.comic.<comic>.<text>`. */
  text: string;
  as: "caption" | "speech" | "shout";
  x: number;
  y: number;
  width: number;
  /** Which side of the balloon points at who speaks, how far along it (%), and where to. */
  tail?: { side: "top" | "bottom" | "left" | "right"; at: number; lean?: number };
}

const WORDS = {
  opening: {
    street: [{ text: "street", as: "caption", x: 616, y: 584, width: 460 }],
    roca: [
      { text: "sit", as: "speech", x: 226, y: 726, width: 380, tail: { side: "bottom", at: 46 } },
    ],
    truco: [{ text: "truco", as: "shout", x: 262, y: 1356, width: 600 }],
    doubts: [
      { text: "no", as: "speech", x: 250, y: 446, width: 360, tail: { side: "top", at: 58 } },
    ],
    laughs: [
      { text: "laugh", as: "speech", x: 690, y: 664, width: 330, tail: { side: "left", at: 62 } },
    ],
    photo: [
      { text: "years", as: "speech", x: 300, y: 1512, width: 560, tail: { side: "top", at: 24 } },
    ],
    teacher: [
      { text: "teach", as: "speech", x: 400, y: 756, width: 700, tail: { side: "bottom", at: 32 } },
    ],
  },
} satisfies Record<string, Record<string, Words[]>>;

export type ComicId = keyof typeof WORDS;
export const COMIC_IDS = Object.keys(WORDS) as ComicId[];

export interface Panel {
  id: string;
  /** Left, top, width and height on its page. */
  box: number[];
  src: string;
  words: Words[];
}

/** A comic's pages, with the player as they are. */
export function pagesOf(comic: ComicId, hero: Hero): Panel[][] {
  const words: Record<string, Words[]> = WORDS[comic];
  return layout[comic].map((page) =>
    page.map(({ id, box, hero: drawn }) => ({
      id,
      box,
      src: artUrl(`/comics/${comic}/${id}${drawn ? `-${hero}` : ""}.webp`),
      words: words[id] ?? [],
    })),
  );
}

/** The drawings that say something with no words, for who can't see them. */
export const SILENT: Record<ComicId, string[]> = { opening: ["cards", "four", "photo"] };
