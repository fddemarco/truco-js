import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setTheme } from "$lib/theme.svelte";
import PetAtHome from "./PetAtHome.svelte";

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom lays nothing out, so nobody has moved.
  vi.stubGlobal(
    "DOMMatrixReadOnly",
    class {
      a = 1;
      b = 0;
      e = 0;
      f = 0;
    },
  );
  // It animates nothing either: Svelte's fade asks for one that ends.
  Element.prototype.animate = () => ({ cancel: () => {}, finished: Promise.resolve() }) as never;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  setTheme("auto");
});
const mood = () => document.querySelector<SVGElement>(".body .mascot")!.dataset.mood;

describe("PetAtHome", () => {
  it("lives on, one thing after the other, and answers a tap", async () => {
    setTheme("night");
    render(PetAtHome);
    expect(screen.getByTestId("pet-at-home").dataset.pet).toBe("cat");
    const seen = new Set<string | undefined>();
    for (let s = 0; s < 40; s++) {
      vi.advanceTimersByTime(1000);
      await tick();
      seen.add(mood());
    }
    expect(seen).toContain("gaze");
    expect(seen).toContain("sleep");
    await fireEvent.click(document.querySelector(".body button")!);
    expect(["peek", "shadow", "fangs"]).toContain(mood());
  });

  it("stops when it leaves the page", () => {
    const { unmount } = render(PetAtHome);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
