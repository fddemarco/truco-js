// @vitest-environment node
import { describe, expect, it } from "vitest";
import { boundGestures, OFFICIAL, signalFor } from "./gestures";

describe("bindings", () => {
  it("map a gesture back to its signal; a signal left out isn't read", () => {
    const binding = { ...OFFICIAL, signal_12: "frown" as const };
    expect(signalFor(binding, "frown")).toBe("signal_12");
    expect(signalFor(binding, "signal_12")).toBeNull();
    expect(boundGestures({ signal_01: "signal_01" })).toEqual(["signal_01"]);
  });
});
