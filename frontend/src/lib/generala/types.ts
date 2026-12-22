/** Generala's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type GeneralaView = Schemas["GeneralaView"];
export type GeneralaSeatView = Schemas["GeneralaSeatView"];
export type GeneralaStepView = Schemas["GeneralaStepView"];
export type GeneralaCreate = Schemas["GeneralaCreate"];
export type GeneralaEvent = Schemas["GeneralaEventView"];
export type GeneralaPlay = Schemas["GeneralaPlay"];
export type Box = Schemas["Box"];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const ROLLS = 3;
export const DICE = [0, 1, 2, 3, 4] as const;
