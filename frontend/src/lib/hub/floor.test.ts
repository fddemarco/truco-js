import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { floorAt } from "./floor";

describe("what is behind a page", () => {
  afterEach(() => {
    delete document.documentElement.dataset.floor;
    history.replaceState(null, "", "/");
  });

  it.each([
    ["/", "wood"],
    ["/truco", "wood"],
    ["/truco/rules", "paper"],
    ["/escoba", "paper"],
    ["/settings", "paper"],
    ["/play/abc", "paper"],
  ])("app.html puts %s on %s before the app loads, as the app does after", (path, floor) => {
    history.replaceState(null, "", path);
    const script = /<script>([\s\S]*?)<\/script>/.exec(readFileSync("src/app.html", "utf8"))![1];
    new Function(script)();
    expect(document.documentElement.dataset.floor).toBe(floor);
    expect(floorAt(path)).toBe(floor);
  });
});
