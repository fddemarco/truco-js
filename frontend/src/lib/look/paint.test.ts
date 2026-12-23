import { render, screen } from "@testing-library/svelte";
import { expect, it } from "vitest";
import { CARD_GAMES } from "./look.svelte";
import Paint from "./Paint.svelte";
import { paint, PAINTS } from "./paint";

/** WCAG's contrast of white on a colour. */
function onWhite(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

it.each(CARD_GAMES)("white text reads on all of %s's paint", (game) => {
  for (const colour of PAINTS[game]) expect(onWhite(colour), colour).toBeGreaterThan(4.5);
});

it("stays a still gradient where the browser has no WebGL", () => {
  render(Paint, { game: "truco" });
  const canvas = screen.getByTestId<HTMLCanvasElement>("paint");
  expect(canvas.getAttribute("style")).toContain(PAINTS.truco[0]);
  canvas.getContext = () => null;
  expect(paint(canvas, PAINTS.truco, false)).toBeNull();
});
