/** The word game's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type PalabrasView = Schemas["PalabrasView"];
export type PalabrasSeatView = Schemas["PalabrasSeatView"];
export type PalabrasStepView = Schemas["PalabrasStepView"];
export type PalabrasCreate = Schemas["PalabrasCreate"];
export type PalabrasEvent = Schemas["EventView"];
export type PalabrasPlay = Schemas["PalabrasPlay"];
export type Lengua = Schemas["Lengua"];
export type Hint = Schemas["PalabrasHintView"];

export const LENGUAS: readonly Lengua[] = ["es", "en"];
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

/** What the game is called, everywhere in the app: change it here. */
export const NAME = "Letrero";
