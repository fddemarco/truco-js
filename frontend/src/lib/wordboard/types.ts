/** The word game's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type WordboardView = Schemas["WordboardView"];
export type WordboardSeatView = Schemas["WordboardSeatView"];
export type WordboardStepView = Schemas["WordboardStepView"];
export type WordboardCreate = Schemas["WordboardCreate"];
export type WordboardEvent = Schemas["EventView"];
export type WordboardPlay = Schemas["WordboardPlay"];
export type Language = Schemas["Language"];
export type Hint = Schemas["WordboardHintView"];

export const LANGUAGES: readonly Language[] = ["es", "en"];
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
