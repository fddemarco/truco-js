/**
 * The story is told with comics: full pages of drawings (`tools/art/comic.py`) and a few words over
 * them, which are here because they change with the language. `layout.json` is written by that
 * script: where each drawing goes on its page of 900 x 1600.
 */
import { artUrl } from "$lib/art";
import type { Hero } from "../story.svelte";
import layout from "./layout.json";

export const PAGE = { width: 900, height: 1600 };

/** What is said over a drawing. `x` and `y` are the middle, in the units of the page. The
 * lines are broken in the message: that is the balloon's shape. */
export interface Words {
  /** Its message is `truco.comic.<comic>.<text>`. */
  text: string;
  as: "caption" | "speech" | "shout";
  x: number;
  y: number;
  /** Which side of the balloon points at who speaks, how far along it (%), and where to. */
  tail?: { side: "top" | "bottom" | "left" | "right"; at: number; lean?: number };
}

const WORDS = {
  opening: {
    street: [{ text: "street", as: "caption", x: 616, y: 584 }],
    roca: [{ text: "sit", as: "speech", x: 226, y: 726, tail: { side: "bottom", at: 46 } }],
    truco: [{ text: "truco", as: "shout", x: 272, y: 1356 }],
    doubts: [{ text: "no", as: "speech", x: 250, y: 446, tail: { side: "top", at: 58 } }],
    laughs: [{ text: "laugh", as: "speech", x: 690, y: 664, tail: { side: "left", at: 62 } }],
    photo: [{ text: "years", as: "speech", x: 300, y: 1512, tail: { side: "top", at: 24 } }],
    teacher: [{ text: "teach", as: "speech", x: 400, y: 756, tail: { side: "bottom", at: 32 } }],
  },
  provincial: {
    road: [{ text: "road", as: "caption", x: 250, y: 74 }],
    notary: [{ text: "you", as: "speech", x: 226, y: 1052, tail: { side: "top", at: 52 } }],
    pilgrim: [{ text: "long", as: "speech", x: 664, y: 706, tail: { side: "bottom", at: 54 } }],
    another: [{ text: "wrong", as: "speech", x: 330, y: 1530, tail: { side: "top", at: 36 } }],
    rivals: [{ text: "rivals", as: "caption", x: 450, y: 1524 }],
  },
  nacional: {
    train: [{ text: "road", as: "caption", x: 240, y: 74 }],
    sister: [{ text: "sister", as: "speech", x: 222, y: 1052, tail: { side: "top", at: 54 } }],
    never: [{ text: "never", as: "speech", x: 664, y: 1052, tail: { side: "top", at: 50 } }],
    silence: [
      {
        text: "silence",
        as: "speech",
        x: 506,
        y: 1180,
        tail: { side: "left", at: 70 },
      },
    ],
    rivals: [{ text: "rivals", as: "caption", x: 450, y: 1524 }],
  },
  mundial: {
    plane: [{ text: "road", as: "caption", x: 240, y: 74 }],
    stays: [{ text: "wait", as: "speech", x: 232, y: 1056, tail: { side: "top", at: 46 } }],
    tiburon: [{ text: "new", as: "speech", x: 640, y: 1196, tail: { side: "left", at: 66 } }],
    rivals: [{ text: "rivals", as: "caption", x: 450, y: 1530 }],
  },
  campeon: {
    played: [{ text: "played", as: "speech", x: 218, y: 92, tail: { side: "right", at: 70 } }],
    best: [{ text: "best", as: "speech", x: 224, y: 1052, tail: { side: "top", at: 60 } }],
    board: [{ text: "board", as: "caption", x: 676, y: 1052 }],
    away: [{ text: "away", as: "caption", x: 420, y: 1536 }],
    club: [{ text: "club", as: "caption", x: 680, y: 590 }],
    steps: [{ text: "steps", as: "caption", x: 640, y: 1536 }],
    champion: [{ text: "sit", as: "speech", x: 450, y: 1490, tail: { side: "top", at: 50 } }],
  },
  final: {
    truco: [{ text: "truco", as: "shout", x: 272, y: 300 }],
    doubts: [{ text: "no", as: "speech", x: 240, y: 1018, tail: { side: "top", at: 50 } }],
    laughs: [{ text: "laugh", as: "speech", x: 690, y: 1236, tail: { side: "left", at: 62 } }],
    yours: [{ text: "yours", as: "speech", x: 400, y: 860, tail: { side: "bottom", at: 34 } }],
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
export const SILENT: Record<ComicId, string[]> = {
  opening: ["cards", "four", "photo"],
  provincial: [],
  nacional: [],
  mundial: ["plate"],
  campeon: ["beret", "looks", "champion"],
  final: ["four"],
};
