import { describe, expect, it } from "vitest";
import { SENAS } from "$lib/avatar/avatar";
import {
  clampIndex,
  SENA_WHEEL,
  senaAt,
  senaDuration,
  slicePosition,
  swipeDirection,
  swipeSteps,
  TapTracker,
  wheelSlice,
} from "./controls";

describe("touch gestures", () => {
  it("moves the picked card one step per swipe distance, both ways", () => {
    expect(swipeSteps(10)).toBe(0);
    expect(swipeSteps(40)).toBe(1);
    expect(swipeSteps(-80)).toBe(-2);
    expect(clampIndex(5, 3)).toBe(2);
    expect(clampIndex(-1, 3)).toBe(0);
    expect(clampIndex(1, 0)).toBe(0);
  });

  it("reads a swipe only when it goes far enough, mostly one way", () => {
    expect(swipeDirection(5, 120)).toBe("down");
    expect(swipeDirection(0, -90)).toBe("up");
    expect(swipeDirection(-100, 10)).toBe("left");
    expect(swipeDirection(100, 10)).toBe("right");
    expect(swipeDirection(10, 30)).toBeNull(); // too short: a tap
    expect(swipeDirection(80, 80)).toBeNull(); // diagonal
  });

  it("counts two taps on the same card within the window as a double tap", () => {
    const taps = new TapTracker(300);
    expect(taps.tap("1-espada", 0)).toBe(false);
    expect(taps.tap("1-espada", 200)).toBe(true);
    // The pair is used up: a third tap starts over.
    expect(taps.tap("1-espada", 300)).toBe(false);
    // Too slow, or another card: not a double tap.
    expect(taps.tap("1-espada", 700)).toBe(false);
    expect(taps.tap("4-oro", 750)).toBe(false);
  });
});

describe("the seña wheel", () => {
  it("holds every seña once", () => {
    expect([...SENA_WHEEL].sort()).toEqual([...SENAS].sort());
  });

  it("picks the slice under the pointer, clockwise from the top, none in the centre", () => {
    expect(wheelSlice(0, -80, 8)).toBe(0);
    expect(wheelSlice(80, 0, 8)).toBe(2);
    expect(wheelSlice(0, 80, 8)).toBe(4);
    expect(wheelSlice(-80, 0, 8)).toBe(6);
    expect(wheelSlice(60, -60, 8)).toBe(1);
    expect(wheelSlice(5, 5, 8)).toBeNull();
    // Brows on top, the signaller's right eye on the viewer's left (C.1).
    expect(senaAt(0, -90)).toEqual({ sena: "sena_01", spot: "cejas" });
    expect(senaAt(-60, -60)?.spot).toBe("ojo_derecho");
  });

  it("lays slices out where the pointer finds them", () => {
    for (let i = 0; i < 8; i++) {
      const p = slicePosition(i, 8, 90);
      expect(wheelSlice(p.x, p.y, 8)).toBe(i);
    }
  });

  it("keeps a seña's length within what the server takes", () => {
    expect(senaDuration(20)).toBe(150);
    expect(senaDuration(900)).toBe(900);
    expect(senaDuration(9000)).toBe(5000);
  });
});
