/** The curves the 3D tables move with. No three.js here, so the flat tables can use them too. */
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
export const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
/** Slow, fast, slow: from 0 to 1. */
export const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
export const smooth = (x: number, min: number, max: number) => {
  const t = clamp((x - min) / (max - min), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Whether the player asked their system for less motion. */
export const calm = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
