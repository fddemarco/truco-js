import { fireEvent, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GAMES } from "$lib/games";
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
const props = () => ({ game: "truco", gameId: "g1" });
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
  // The latest first visit: with an early one, it could be over by the time a test looks.
  vi.spyOn(Math, "random").mockReturnValue(0.99);
  screenIs();
  setTheme("night");
});
afterEach(() => {
  setTheme("auto");
  vi.useRealTimers();
  vi.restoreAllMocks();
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

  it("waits while the table asks it to", async () => {
    const { container, rerender } = render(MascotFloor, { props: { ...props(), wait: true } });
    await pass(FIRST_MS[1] * 2);
    expect(who(container)).toEqual([]);
    await rerender({ wait: false });
    await pass(3000);
    expect(who(container)).toEqual(["cat"]);
  });

  it("has her bring the box of the game being played", async () => {
    const boxes = new Set<string>();
    for (const { id } of GAMES) {
      const { container, unmount } = render(MascotFloor, { props: { game: id, gameId: "g1" } });
      await until(() => !!container.querySelector("[data-box]"));
      boxes.add(container.querySelector(".carried")!.innerHTML);
      unmount();
    }
    expect(boxes.size).toBe(GAMES.length);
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

describe("the games' tables", () => {
  const tables = import.meta.glob<string>(
    ["../*/*Table.svelte", "../components/GameTable.svelte"],
    {
      eager: true,
      query: "?raw",
      import: "default",
    },
  );
  // Conga is played at chinchón's table.
  const at = (id: string) =>
    Object.entries(tables)
      .filter(([path]) =>
        path.startsWith({ truco: "../components/", conga: "../chinchon/" }[id] ?? `../${id}/`),
      )
      .map(([, source]) => source);
  it.each(GAMES.map((g) => g.id))("%s has room for them", (id) => {
    const own = at(id).join("\n");
    // The kit's card table has the floor and the felt of those that use it.
    const source = own.includes("<CardTable") ? tables["../table/CardTable.svelte"] : own;
    expect(source).toContain("<MascotFloor");
    // Something says where its board is.
    expect(source).toMatch(/data-solid|ceiling=/);
  });
});
