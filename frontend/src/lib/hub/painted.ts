/**
 * The games whose matchbook is painted (docs/art-prompts.md, Part 5) and imported into
 * static/hub/ by `pnpm import-art`, with the picture's size. The others show the box drawn in
 * labels.ts. Read by the import script too, so it imports nothing but types.
 */
import type { GameId } from "../games";

export const PAINTED: Partial<Record<GameId, { width: number; height: number }>> = {
  truco: { width: 800, height: 902 },
};
