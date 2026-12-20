/**
 * Layout switches. Every part of a layout is always in the page, so nothing jumps when it comes
 * and goes: a part that is switched off keeps its room, but is invisible, can't be clicked or
 * focused (inert) and is hidden from screen readers. Spread it on the element:
 * `<div {...off(!open)}>`. The look is `[data-off]` in app.css.
 */
export function off(hidden: boolean): {
  "data-off"?: true;
  "aria-hidden"?: true;
  inert?: true;
} {
  return hidden ? { "data-off": true, "aria-hidden": true, inert: true } : {};
}

/** A size given as px (a number) or as any CSS length, such as `var(--card)` or `clamp(...)`. */
export type Length = number | string;

export function cssLength(size: Length): string {
  return typeof size === "number" ? `${size}px` : size;
}
