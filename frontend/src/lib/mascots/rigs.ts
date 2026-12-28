/** Every pet's drawing, and what the home screen needs to know of it (PetLife.svelte). */
import { carpincho } from "./carpincho";
import { CAT_FUR, DOG_FUR } from "./coats";
import { cat, dog } from "./drawing";
import type { Pet } from "./visits";

export interface Rig {
  name: string;
  /** `game`: whose matchbox she brings. Only the cat has one. */
  draw: (game?: string) => string;
  /**
   * Sitting, the middle of its head, half its width, and the line under its eyes: what shows over a
   * box's edge.
   */
  head: { x: number; half: number; eyes: number };
  /** A paw over that edge, drawn round 0 0. */
  paw: string;
}

const INK = "#1d120b";
const paw = (fill: string, line: string) =>
  `<path d="M-13 9C-16-4-11-11 0-11S16-4 13 9Q0 15-13 9Z" fill="${fill}" stroke="${line}" stroke-width="3"/><path d="M-4 9V2M4 9V2" stroke="${line}" stroke-width="2.400"/>`;

export const RIGS: Record<Pet, Rig> = {
  cat: {
    name: "Nocturna",
    draw: cat,
    head: { x: 168, half: 58, eyes: 64 },
    paw: paw(CAT_FUR.coat, CAT_FUR.outline),
  },
  dog: {
    name: "Pochoclo",
    draw: () => dog,
    head: { x: 150, half: 63, eyes: 116 },
    paw: paw(DOG_FUR.coat, DOG_FUR.outline),
  },
  carpincho: {
    name: "Tiburcio",
    draw: () => carpincho,
    head: { x: 178, half: 50, eyes: 104 },
    paw: paw("#5a3820", INK),
  },
};
