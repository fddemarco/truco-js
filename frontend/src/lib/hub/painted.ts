/**
 * The games with a painted picture (docs/art-prompts.md, Part 5), imported into static/hub/ by
 * `pnpm import-art --only hub`, and the size of the big one: each `lib/<id>/painted.json`. A `book`
 * is a whole matchbook, cut out of its background (Matchbook.svelte); a `label` is flat 3:2
 * artwork, printed on the drawn box in place of its drawing (Matchbox.svelte). The other games
 * show that drawing (labels.ts).
 */
import { byGame } from "$lib/byGame";

export interface Painted {
  shape: "book" | "label";
  width: number;
  height: number;
}

export const PAINTED: Partial<Record<string, Painted>> = byGame(
  import.meta.glob<Painted>("../*/painted.json", { eager: true, import: "default" }),
);
