import { fireEvent, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setTheme } from "$lib/theme.svelte";
import MascotFloor from "./MascotFloor.svelte";
import { AGAIN_MS, FIRST_MS } from "./visits";

function screenIs({ roomy = true, calm = false } = {}) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduced-motion") ? calm : query.includes("min-width") && roomy,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}
const el = () => document.createElement("div");
const props = () => ({
  gameId: "g1",
  box: "/hub/truco-small.webp",
  pace: 1,
  score: el(),
  felt: el(),
  under: el(),
});
const who = (c: HTMLElement) =>
  [...c.querySelectorAll<HTMLElement>("[data-mascot]")].map((e) => e.dataset.mascot);
const mood = (c: HTMLElement) => c.querySelector<HTMLElement>("[data-mascot]")?.dataset.mood;
const floor = (c: HTMLElement) =>
  [...c.querySelectorAll<HTMLElement>("[data-left]")].map((e) => e.dataset.left).sort();
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
/** Until something is so, a quarter of a second at a time. */
async function until(so: () => boolean, max = 120_000) {
  for (let t = 0; t < max; t += 250) {
    if (so()) return;
    await pass(250);
  }
  throw new Error("it never was");
}

beforeEach(() => {
  vi.useFakeTimers();
  screenIs();
  setTheme("night");
});
afterEach(() => {
  setTheme("auto");
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("MascotFloor", () => {
  it("has a visit soon in every game, and another one later", async () => {
    const { container } = render(MascotFloor, { props: props() });
    expect(who(container)).toEqual([]);
    await pass(FIRST_MS[1]);
    expect(who(container)).toEqual(["cat"]);
    await until(() => !who(container).length);
    expect(floor(container)).toEqual(["bone", "box"]);
    await until(() => who(container).length > 0, AGAIN_MS[1] + 1000);
    expect(who(container)).toEqual(["cat"]);
    expect(container.querySelector("[data-box]")).toBeNull(); // it is on the floor
  });

  it("brings Pochoclo by day, who takes a tap and leaves popcorn", async () => {
    setTheme("day");
    const { container } = render(MascotFloor, { props: props() });
    await pass(FIRST_MS[1]);
    expect(who(container)).toEqual(["dog"]);
    await fireEvent.click(container.querySelector("[data-mascot] button")!);
    expect(mood(container)).toBe("happy");
    await until(() => !who(container).length);
    expect(floor(container)).toContain("corn");
  });

  it("sends one away before the other comes when the time of day changes", async () => {
    const { container } = render(MascotFloor, { props: props() });
    await pass(FIRST_MS[1]);
    await until(() => mood(container) === "sleep");
    setTheme("day");
    await tick();
    expect(who(container)).toEqual(["cat"]);
    expect(mood(container)).toBe("walk");
    const seen = new Set<string>();
    await until(() => {
      seen.add(who(container).join());
      return who(container)[0] === "dog";
    });
    expect(seen).toEqual(new Set(["cat", "", "dog"]));
    expect(floor(container)).toEqual(["bone", "box"]); // what she left is still there
  });

  it("waits while a surprise has the floor", async () => {
    const { container, rerender } = render(MascotFloor, { props: { ...props(), wait: true } });
    await pass(FIRST_MS[1] * 2);
    expect(who(container)).toEqual([]);
    await rerender({ wait: false });
    await pass(3000);
    expect(who(container)).toEqual(["cat"]);
  });

  it("clears the floor when the game ends, and comes again in the next one", async () => {
    const { container, rerender } = render(MascotFloor, { props: props() });
    await pass(FIRST_MS[1]);
    await until(() => floor(container).length > 0);
    await rerender({ over: true });
    expect([who(container), floor(container)]).toEqual([[], []]);
    await pass(AGAIN_MS[1]);
    expect(who(container)).toEqual([]);
    await rerender({ over: false, gameId: "g2" });
    await pass(FIRST_MS[1]);
    expect(who(container)).toEqual(["cat"]);
  });

  it("comes with reduced motion too, without walking, and never on a small screen", async () => {
    screenIs({ calm: true });
    const still = render(MascotFloor, { props: props() });
    await pass(FIRST_MS[1]);
    expect(who(still.container)).toEqual(["cat"]);
    const walker = still.container.querySelector<HTMLElement>(".walker")!;
    expect(walker.style.transitionDuration).toBe("0ms");
    still.unmount();
    screenIs({ roomy: false });
    const { container } = render(MascotFloor, { props: props() });
    await pass(FIRST_MS[1] + AGAIN_MS[1]);
    expect(who(container)).toEqual([]);
  });
});
