/** Ludo's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type LudoView = Schemas["LudoView"];
export type LudoSeatView = Schemas["LudoSeatView"];
export type LudoStepView = Schemas["LudoStepView"];
export type LudoCreate = Schemas["LudoCreate"];
export type LudoEvent = Schemas["LudoEventView"];
export type LudoMove = Schemas["LudoMoveView"];
export type LudoPlay = Schemas["LudoPlay"];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
