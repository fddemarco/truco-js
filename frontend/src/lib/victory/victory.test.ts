import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { back, reach, soft, track } from "./rig";
import { mouthAt, viewOf } from "./scene";
import { SCENES } from "./scenes";
import Victory from "./Victory.svelte";

describe("track", () => {
  it("goes from key to key, and stays at the first and the last", () => {
    const keys = [[1, 10], [2, 20, soft], [3, 0, back]] as const; // prettier-ignore
    const at = [0, 1, 1.5, 2, 3, 9].map((t) => Math.round(track(t, keys)));
    expect(at).toEqual([10, 10, 15, 20, 0, 0]);
  });
});

describe("reach", () => {
  const shoulder = { x: 0, y: 0 };
  it("puts the hand where it is asked, with both bones whole", () => {
    const arm = reach(shoulder, { x: -90, y: -70 }, 140, 140, -1);
    expect(arm.hand.x).toBeCloseTo(-90);
    expect(arm.hand.y).toBeCloseTo(-70);
    expect(Math.hypot(arm.elbow.x, arm.elbow.y)).toBeCloseTo(140);
    expect(Math.hypot(arm.hand.x - arm.elbow.x, arm.hand.y - arm.elbow.y)).toBeCloseTo(140);
  });
  it("lets the elbow fall under a raised hand", () => {
    expect(reach(shoulder, { x: -90, y: -70 }, 140, 140, -1).elbow.y).toBeGreaterThan(0);
    expect(reach(shoulder, { x: 90, y: -70 }, 140, 140, 1).elbow.y).toBeGreaterThan(0);
  });
  it("stretches no further than the arm", () => {
    const { hand } = reach(shoulder, { x: 900, y: 0 }, 140, 140, 1);
    expect(hand.x).toBeCloseTo(279);
  });
});

describe.each(SCENES)("$id", (scene) => {
  it.each([[1920, 1080], [412, 915], [1024, 768], [2560, 1080]])("has every part in a real place at %i×%i", (w, h) => {
    const view = viewOf(w, h);
    for (let t = 0; t <= scene.ms / 1000; t += 0.05) {
      for (const { x = 0, y = 0, turn = 0, scale = 1 } of Object.values(scene.pose(t, view))) {
        expect([x, y, turn, scale].flat().every(Number.isFinite)).toBe(true);
      }
    }
  }); // prettier-ignore
  it("closes its mouth once it has spoken", () => {
    expect(scene.line).toBeGreaterThan(scene.title);
    expect(mouthAt([[1, "a"], [2, "rest"]], 2.5)).toBe("rest"); // prettier-ignore
  });
});

describe("Victory", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // prettier-ignore
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  const [scene] = SCENES;

  it("says who won and what the avatar says, at its time", async () => {
    const { rerender } = render(Victory, { scene, name: "Ana", onDone: vi.fn(), at: 0.1 });
    expect(screen.queryByText("Ana")).toBeNull();
    await rerender({ at: scene.line + 0.5 });
    expect(screen.getByText("Ana")).toBeTruthy();
    expect(screen.getByText(scene.says)).toBeTruthy();
  });
  it("is skipped with a tap or a key", async () => {
    const onDone = vi.fn();
    render(Victory, { scene, name: "Ana", onDone });
    await fireEvent.click(screen.getByRole("button", { name: "Saltar" }));
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(onDone).toHaveBeenCalledTimes(2);
  });
  it("gives way at once without a connection", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline")))); // prettier-ignore
    const onDone = vi.fn();
    render(Victory, { scene: { ...scene, id: "none", character: "roca" }, name: "Ana", onDone });
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
  });
});
