/** Naval battle's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type NavalView = Schemas["NavalView"];
export type NavalSeatView = Schemas["NavalSeatView"];
export type NavalStepView = Schemas["NavalStepView"];
export type NavalCreate = Schemas["NavalCreate"];
export type NavalEvent = Schemas["NavalEventView"];
export type NavalPlay = Schemas["NavalPlay"];
export type ShipKind = Schemas["ShipKind"];
export type Fleet = Schemas["Fleet"];
export type Firing = Schemas["Firing"];
export type Ship = Pick<Schemas["ShipModel"], "kind" | "cell" | "down">;
export type Shot = Schemas["ShotView"];
