/** Backgammon's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type BackgammonView = Schemas["BackgammonView"];
export type BackgammonStepView = Schemas["BackgammonStepView"];
export type BackgammonCreate = Schemas["BackgammonCreate"];
export type BackgammonEvent = Schemas["BackgammonEventView"];
export type BackgammonPlay = Schemas["BackgammonPlay"];
export type Win = Schemas["Win"];

export const TARGETS = [1, 3, 5, 7] as const;
