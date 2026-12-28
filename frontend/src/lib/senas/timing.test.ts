// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { SenaView } from "$lib/api/client";
import { LATE_MS, SenaDisplay } from "./timing";

const sena = (seat: number, start_ms: number, duration_ms: number): SenaView => ({
  seat,
  sena: "sena_01",
  spot: "cejas",
  start_ms,
  duration_ms,
  target: null,
});

describe("SenaDisplay", () => {
  it("shows a seña while it is held, and not before it starts", () => {
    const d = new SenaDisplay();
    const s = [sena(1, 1000, 500)];
    expect(d.at(s, 900, 100).size).toBe(0);
    expect(d.at(s, 1000, 100).get(1)).toBe(s[0]);
    expect(d.at(s, 1500, 100).has(1)).toBe(true);
    expect(d.at(s, 1501, 100).has(1)).toBe(false);
  });

  it("keeps a seña seen late on screen at least the minimum", () => {
    const d = new SenaDisplay();
    // held 200 ms, but first seen 150 ms after it ended (between two polls)
    const s = [sena(2, 1000, 200)];
    expect(d.at(s, 1350, 100).has(2)).toBe(true);
    expect(d.at(s, 1450, 100).has(2)).toBe(true);
    expect(d.at(s, 1451, 100).has(2)).toBe(false);
  });

  it("stretches a quick seña to the minimum, from when it was first seen", () => {
    const d = new SenaDisplay();
    const s = [sena(2, 1000, 200)];
    expect(d.at(s, 1100, 1000).has(2)).toBe(true);
    expect(d.at(s, 2100, 1000).has(2)).toBe(true);
    expect(d.at(s, 2101, 1000).has(2)).toBe(false);
  });

  it("doesn't replay old señas when arriving at the table", () => {
    const d = new SenaDisplay();
    const s = [sena(3, 1000, 200)];
    expect(d.at(s, 1200 + LATE_MS + 1, 100).has(3)).toBe(false);
  });

  it("shows a seat's latest seña", () => {
    const d = new SenaDisplay();
    const first = sena(1, 1000, 100);
    const second = sena(1, 1050, 500);
    expect(d.at([first, second], 1060, 1000).get(1)).toBe(second);
  });
});
