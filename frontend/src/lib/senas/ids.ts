/**
 * The señas the camera reads, in the order of `SENAS` in `$lib/avatar/avatar`. Kept here so the
 * pure seña modules load in Node (`pnpm senas`), where `$lib` aliases don't resolve.
 */
import type { Sena } from "../avatar/avatar.ts";

export type { Sena };

export const SENAS: readonly Sena[] = [
  "sena_01",
  "sena_02",
  "sena_03",
  "sena_04",
  "sena_05",
  "sena_06",
  "sena_07",
  "sena_12",
];
