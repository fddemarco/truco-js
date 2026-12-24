import { render } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { APP_NAME } from "$lib/app";
import { spell } from "$lib/hub/matches";
import { eggMarks, EGGS, type Egg } from "./eggs";
import FloorShow from "./FloorShow.svelte";

/** The screen: big enough for the show, or with reduced motion asked for. */
function screenIs({ roomy = true, calm = false } = {}) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduced-motion") ? calm : roomy,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}
/** A game whose first surprise is this one. */
function gameWith(egg: Egg) {
  for (let i = 0; ; i++) if (eggMarks(`g${i}`, 30)[0].egg === egg) return `g${i}`;
}
const props = { gameId: gameWith("mate"), target: 30, points: 4, manos: 3, pace: 0.5 };
const shown = (c: HTMLElement) => c.querySelector<HTMLElement>("[data-egg]")?.dataset.egg ?? null;

beforeEach(() => {
  vi.useFakeTimers();
  screenIs();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("FloorShow", () => {
  it("waits for the mano to end, plays once, and leaves", async () => {
    const { container, rerender } = render(FloorShow, { props });
    await rerender({ points: 16 }); // the envido is paid, the mano goes on
    expect(shown(container)).toBeNull();
    await rerender({ manos: 4 });
    expect(shown(container)).toBe("mate");
    await vi.advanceTimersByTimeAsync(8000);
    expect(shown(container)).toBeNull();
    await rerender({ manos: 5 });
    expect(shown(container)).toBeNull();
  });

  it("draws every one of them", async () => {
    for (const egg of EGGS) {
      const { container, rerender, unmount } = render(FloorShow, {
        props: { ...props, gameId: gameWith(egg) },
      });
      await rerender({ points: 16, manos: 4 });
      expect(shown(container)).toBe(egg);
      expect(container.querySelector("svg, img")).toBeTruthy();
      unmount();
    }
  });

  it("spells the whole name in matches, in one line or in two", async () => {
    const boxes = [];
    for (const stacked of [false, true]) {
      const { container, rerender } = render(FloorShow, {
        props: { ...props, gameId: gameWith("ignitro"), stacked },
      });
      await rerender({ points: 16, manos: 4 });
      expect(container.querySelectorAll(".match")).toHaveLength(spell(APP_NAME).matches.length);
      const [, , width, height] = container
        .querySelector("svg")!
        .getAttribute("viewBox")!
        .split(" ")
        .map(Number);
      boxes.push(width / height);
    }
    expect(boxes[0]).toBeGreaterThan(2.5);
    expect(boxes[1]).toBeLessThan(1);
  });

  it("doesn't bring back an old one when the table opens mid-partido", () => {
    const { container } = render(FloorShow, { props: { ...props, points: 40, manos: 12 } });
    expect(shown(container)).toBeNull();
  });

  it("stays out of the end of the partido, small screens and reduced motion", async () => {
    const ended = render(FloorShow, { props });
    await ended.rerender({ points: 34, manos: 9, over: true });
    expect(shown(ended.container)).toBeNull();
    for (const where of [{ roomy: false }, { calm: true }]) {
      screenIs(where);
      const { container, rerender } = render(FloorShow, { props });
      await rerender({ points: 16, manos: 4 });
      expect(shown(container)).toBeNull();
    }
  });
});
