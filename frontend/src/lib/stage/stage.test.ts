// @vitest-environment node
/**
 * three.js reaches only the pages with a 3D table (docs/adr/0016): the modules that import it
 * are the stage's and each game's `scene.ts` (and its `models.ts`), and nothing else imports those but with
 * `await import()` or for their types.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { hasWebGL } from "./webgl";

const SRC = join(process.cwd(), "src");
const LIB = join(SRC, "lib");
const sources = readdirSync(SRC, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && /\.(ts|svelte)$/.test(f.name) && !f.name.endsWith(".test.ts"))
  .map((f) => join(f.parentPath, f.name));

/** What a file imports when it loads: not types, not `import()`. */
function imports(path: string): string[] {
  const text = readFileSync(path, "utf8");
  return [...text.matchAll(/^\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+"([^"]+)"/gm)]
    .filter((m) => !/^\s*import\s*\{(?:\s*type\s+\w+,?)+\s*\}/.test(m[0]))
    .map((m) => (m[1].startsWith(".") ? `$lib/${relative(LIB, join(path, "..", m[1]))}` : m[1]));
}

const HEAVY =
  /^(three(\/|$)|\$lib\/stage\/(stage|room|light|surfaces|table|dice\/(die|cup))$)|\/(scene|models)$/;
const inScene = (path: string) =>
  /\/(scene|models)\.ts$/.test(path) ||
  /\/stage\/(stage|room|light|surfaces|table|dice\/(die|cup))\.ts$/.test(path);

describe("the 3D stage", () => {
  it("is loaded only by the scenes", () => {
    const wrong = sources
      .filter((path) => !inScene(path))
      .flatMap((path) =>
        imports(path)
          .filter((name) => HEAVY.test(name))
          .map((name) => `${relative(SRC, path)} imports ${name}`),
      );
    expect(wrong).toEqual([]);
    expect(sources.filter(inScene).length).toBeGreaterThanOrEqual(5);
  });

  it("isn't used where there is no WebGL", () => {
    expect(hasWebGL()).toBe(false); // jsdom
  });
});
