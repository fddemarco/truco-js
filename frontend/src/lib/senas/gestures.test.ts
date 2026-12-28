// @vitest-environment node
import { describe, expect, it } from "vitest";
import { boundGestures, OFFICIAL, senaFor } from "./gestures";

describe("bindings", () => {
  it("map a gesture back to its seña; a seña left out isn't read", () => {
    const binding = { ...OFFICIAL, sena_12: "ceno" as const };
    expect(senaFor(binding, "ceno")).toBe("sena_12");
    expect(senaFor(binding, "sena_12")).toBeNull();
    expect(boundGestures({ sena_01: "sena_01" })).toEqual(["sena_01"]);
  });
});
