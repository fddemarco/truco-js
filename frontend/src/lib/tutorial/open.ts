/** What of the learning path is still locked: only the seminar, until the story is finished. */
import { story } from "$lib/story/story.svelte";
import type { Tier } from "./levels";

/** The end is the last partido, against Roca: never say so before it (the story's secret). */
export const isLocked = (tier: Tier): boolean => tier === "seminar" && !story().final;
