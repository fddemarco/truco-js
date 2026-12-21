import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// Textures are prebuilt images (docs/ui-decisions/static-textures.md): the browser never works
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
