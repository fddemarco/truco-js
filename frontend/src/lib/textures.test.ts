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
  // Each look's panels (lib/look): classic's, then the themes'.
  const panels = ["table", "themes"].flatMap((name) =>
    [
      ...readFileSync(`src/lib/look/${name}.css`, "utf8").matchAll(
        /--table-panel-layers:([^;]*);/g,
      ),
    ].map((m) => m[1]),
  );
  expect(panels.length).toBeGreaterThan(1);
  expect(panels[0]).toMatch(/wood-grain\.webp"\)[^,]*\d+rem/);
  for (const layers of panels) expect(layers).not.toMatch(/cover|contain|%/);
});

test("what is behind the page stays put when the window gets workshop", () => {
  // A phone hides its bars after a scroll. Laid from the top by rem and vw, nothing moves.
  const layers = ["src/app.css", "src/night.css", "src/lib/hub/bar-table.css"].flatMap((path) =>
    [...readFileSync(path, "utf8").matchAll(/^[^\n]*\bbody(::before)? \{([^}]*)\}/gm)].flatMap(
      (rule) => /background:([^;]*);/.exec(rule[2])?.[1] ?? [],
    ),
  );
  expect(layers.length).toBeGreaterThanOrEqual(8);
  // A theme's page is on its floor.
  const themes = readFileSync("src/lib/look/themes.css", "utf8");
  layers.push(...[...themes.matchAll(/--table-floor:([^;]*);/g)].map((m) => m[1]));
  for (const layer of layers) expect(layer).not.toMatch(/cover|contain|center|fixed|%|d?vh/);
});
