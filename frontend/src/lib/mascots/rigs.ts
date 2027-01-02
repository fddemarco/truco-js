/** Every pet, by its id: each one registers itself with its file in `pets/`. */
import type { Label } from "$lib/i18n.svelte";
import type { Manner } from "./acts";
import type { Pet } from "./visits";

export interface Rig {
  /** The name of its file, and its class on the drawing: `.mascot.<id>`. */
  id: Pet;
  name: Label;
  /** `game`: whose matchbox she brings. Only the cat has one. */
  draw: (game?: string) => string;
  /**
   * Sitting, the middle of its head, half its width, and the line under its eyes: what shows over a
   * box's edge.
   */
  head: { x: number; half: number; eyes: number };
  /** A paw over that edge, drawn round 0 0. */
  paw: string;
  /** How it is on the home screen. */
  manner: Manner;
}

export const RIGS: Readonly<Record<Pet, Rig>> = Object.fromEntries(
  Object.values(import.meta.glob<Rig>("./pets/*.ts", { eager: true, import: "default" })).map(
    (rig) => [rig.id, rig],
  ),
);
