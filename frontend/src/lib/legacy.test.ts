// @vitest-environment node
import { describe, expect, it } from "vitest";
import { movedPath } from "./legacy";

describe("movedPath", () => {
  it("sends truco's old pages under /truco, keeping the rest of the link", () => {
    expect(movedPath("/learn")).toBe("/truco/learn");
    expect(movedPath("/learn/machete")).toBe("/truco/learn/machete");
    expect(movedPath("/rules/")).toBe("/truco/rules");
    expect(movedPath("/rules/teams", "?x=1")).toBe("/truco/rules/teams?x=1");
  });

  it("sends the old setup page to truco's home, or to the local one it asked for", () => {
    expect(movedPath("/play")).toBe("/truco");
    expect(movedPath("/truco/play", "?page=bots")).toBe("/truco");
    expect(movedPath("/truco/play/", "?where=local")).toBe("/truco/local");
  });

  it("leaves the table and every other page where they are", () => {
    expect(movedPath("/play/abc123")).toBeNull();
    expect(movedPath("/")).toBeNull();
    expect(movedPath("/truco/local")).toBeNull();
    expect(movedPath("/settings/profile")).toBeNull();
    expect(movedPath("/players")).toBeNull();
    expect(movedPath("/learning")).toBeNull();
  });

  it("sends the links from when the code was in Spanish to today's", () => {
    expect(movedPath("/damas")).toBe("/checkers");
    expect(movedPath("/casita/local", "?x=1")).toBe("/house/local?x=1");
    expect(movedPath("/chancho/learn/cuatro-iguales")).toBe("/pig/learn/four-alike");
    expect(movedPath("/truco/rules/senas")).toBe("/truco/rules/signals");
    expect(movedPath("/rules/partido")).toBe("/truco/rules/match");
    expect(movedPath("/play/damas")).toBeNull();
  });
});
