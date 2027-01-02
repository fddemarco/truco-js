import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LOOKS } from "$lib/profile.svelte";

// A theme is only a set of values for the variables of table.css: these checks keep it so, for
// the ones there are and the next ones.
const read = (path: string) => readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rules = (css: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selector: selector.trim(),
    values: new Map(
      [...body.matchAll(/([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()] as const),
    ),
  }));

const [classic] = rules(read("src/lib/look/table.css"));
const names = [...classic.values.keys()].sort();
const themes = LOOKS.filter((look) => look !== "classic" && look !== "arcade");
const themeRules = rules(read("src/lib/look/themes.css"));
const valuesOf = (theme: string) =>
  themeRules.find((r) => r.selector === `[data-look="${theme}"]`)?.values ?? new Map();

/** WCAG's contrast of two colours. */
function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

describe.each(themes)("the theme %s", (theme) => {
  const values = valuesOf(theme);

  it("gives every variable of the table a value, and nothing else", () => {
    expect([...values.keys()].sort()).toEqual(names);
  });

  it("has writing that reads on its panels, its felt and its buttons", () => {
    const felt = values.get("--table-felt")!.match(/#[0-9a-f]{6}/g)!;
    const grounds = ["--table-panel", "--panel-solid", "--panel-dark", "--choice"].map((name) =>
      values.get(name)!,
    );
    for (const ground of [...grounds, ...felt])
      for (const ink of ["--table-ink", "--table-bright", "--table-line"])
        expect(contrast(values.get(ink)!, ground), `${ink} on ${ground}`).toBeGreaterThan(4.5);
    expect(
      contrast(values.get("--table-on-accent")!, values.get("--table-accent")!),
    ).toBeGreaterThan(4.5);
  });
});

it("no theme has a rule of its own: the rest is the same for all of them", () => {
  for (const { selector } of themeRules)
    if (!themes.some((theme) => selector === `[data-look="${theme}"]`))
      expect(selector).toMatch(/^:root\[data-dressed\]/);
});

it("every table variable a component uses exists", () => {
  const sources = readdirSync("src", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.(svelte|css)$/.test(f.name))
    .map((f) => readFileSync(join(f.parentPath, f.name), "utf8"));
  const used = sources.flatMap((s) => [...s.matchAll(/var\((--table-[\w-]+)/g)].map((m) => m[1]));
  // One a component sets for itself (truco's --table-w) is its own.
  const known = new Set(
    sources.flatMap((s) => [...s.matchAll(/(--table-[\w-]+):/g)].map((m) => m[1])),
  );
  expect(used.length).toBeGreaterThan(50);
  expect([...new Set(used)].filter((name) => !known.has(name))).toEqual([]);
});

it("a lesson is a blackboard in every look", () => {
  for (const path of [
    "src/lib/learn/LessonPlayer.svelte",
    "src/lib/components/tutorial/Lesson.svelte",
    "src/routes/truco/learn/machete/+page.svelte",
  ])
    expect(readFileSync(path, "utf8"), path).toMatch(
      /data-look="chalkboard"\s+class="theme-table table-panel/,
    );
});
