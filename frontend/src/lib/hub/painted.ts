/**
 * The games with a painted picture (docs/art-prompts.md, Part 5), imported into static/hub/ by
 * `pnpm import-art --only hub`, and the size of the big one. A `book` is a whole matchbook, cut
 * out of its background (Matchbook.svelte); a `label` is flat 3:2 artwork, printed on the drawn
 * box in place of labels.ts's drawing (Matchbox.svelte). The other games show that drawing.
 * Read by the import script too, so it imports nothing but types.
 */
import type { GameId } from "../games";

export interface Painted {
  shape: "book" | "label";
  width: number;
  height: number;
  /** The part of the source to keep, when the painting leaves too much air around it. */
  crop?: { left: number; top: number; width: number; height: number };
}

export const PAINTED: Partial<Record<GameId, Painted>> = {
  truco: { shape: "book", width: 800, height: 902 },
  escoba: { shape: "label", width: 800, height: 533 },
  chinchon: { shape: "label", width: 800, height: 533 },
  casita: { shape: "label", width: 800, height: 533 },
  poker: {
    shape: "label",
    width: 800,
    height: 533,
    crop: { left: 172, top: 180, width: 900, height: 600 },
  },
  mahjong: { shape: "label", width: 800, height: 533 },
};
