import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// Textures are prebuilt images (docs/table-design.md, Scenery): the browser never works
// one out while a menu or a table is on screen, and never asks for one that isn't there.
const sources = readdirSync("src", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && /\.(svelte|css)$/.test(f.name))
  .map((f) => {
    const path = join(f.parentPath, f.name);
    return { path, text: readFileSync(path, "utf8") };
  });

test("no SVG noise filters in the pages", () => {
  expect(sources.filter((s) => s.text.includes("<feTurbulence")).map((s) => s.path)).toEqual([]);
});

test("every background image exists", () => {
  const named = sources.flatMap((s) =>
    [...s.text.matchAll(/url\("(\/[^"]+)"\)/g)].map((m) => ({ path: s.path, url: m[1] })),
  );
  expect(named.length).toBeGreaterThan(0);
  expect(named.filter((n) => !existsSync(join("static", n.url)))).toEqual([]);
});

test("the wood keeps its size when a panel grows", () => {
  const css = readFileSync("src/app.css", "utf8");
  const wood = /url\("\/ui\/wood-grain\.webp"\)([^,;]*)/.exec(css);
  expect(wood?.[1]).toMatch(/\d+rem/);
  expect(wood?.[1]).not.toMatch(/cover|contain|%/);
});

test("what is behind the page stays put when the window gets taller", () => {
  // A phone hides its bars after a scroll. Laid from the top by rem and vw, nothing moves.
  const layers = ["src/app.css", "src/night.css", "src/lib/hub/bar-table.css"].flatMap((path) =>
    [...readFileSync(path, "utf8").matchAll(/^[^\n]*\bbody(::before)? \{([^}]*)\}/gm)].flatMap(
      (rule) => /background:([^;]*);/.exec(rule[2])?.[1] ?? [],
    ),
  );
  expect(layers.length).toBeGreaterThanOrEqual(8);
  for (const layer of layers) expect(layer).not.toMatch(/cover|contain|center|fixed|%|d?vh/);
});
