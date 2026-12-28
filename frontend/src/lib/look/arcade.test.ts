// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The arcade look is one stylesheet over components that don't know about it: these checks are
// what tells someone who renames a class that the look was using it.
const css = readFileSync("src/lib/look/arcade.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const selectors = [...css.matchAll(/([^{}]+)\{/g)]
  .map((m) => m[1].trim())
  .filter((s) => !s.startsWith("@") && !/^(from|to|[\d%,\s]+)$/.test(s));

describe("arcade.css", () => {
  it("only touches pages with the look on", () => {
    expect(selectors.length).toBeGreaterThan(20);
    for (const s of selectors) expect(s).toContain(':root[data-look="arcade"]');
  });

  it("names only classes the components still have", () => {
    const sources = readdirSync("src", { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && /\.(svelte|ts)$/.test(f.name) && !f.name.includes(".test."))
      .map((f) => readFileSync(join(f.parentPath, f.name), "utf8"))
      .join("\n");
    const classes = new Set(selectors.flatMap((s) => s.match(/\.[a-zA-Z][\w-]*/g) ?? []));
    // KaTeX writes its own.
    classes.delete(".katex-display");
    const gone = [...classes].filter(
      (c) => !new RegExp(`(?<![\\w-])${c.slice(1)}(?![\\w-])`).test(sources),
    );
    expect(gone).toEqual([]);
  });
});
