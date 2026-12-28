// @vitest-environment node
import katex from "katex";
import { describe, expect, it } from "vitest";
import { LEVELS, type Text } from "./levels";
import { lessonMarkdown } from "./markdown";

describe("lesson markdown with math", () => {
  it("renders inline and displayed math, leaving TeX out of markdown", () => {
    const html = lessonMarkdown(String.raw`**Sea** $x_1 * y_2$ y $$\frac{a}{b}$$ fin`);
    expect(html).toContain("<strong>Sea</strong>");
    expect(html).toContain('class="katex"');
    expect(html).toContain('class="katex-display"');
    // The underscores and the star stayed TeX, not emphasis.
    expect(html).not.toContain("<em>");
    expect(html).toContain("fin");
  });

  it("keeps an escaped dollar as text", () => {
    expect(lessonMarkdown(String.raw`cuesta \$5`)).toBe("cuesta $5");
  });

  it("keeps a number with its percent sign", () => {
    expect(lessonMarkdown("el 75 % de las veces")).toContain("75\u00a0%");
  });

  it("parses every formula in the lessons", () => {
    const texts: Text[] = LEVELS.flatMap((level) =>
      level.steps.flatMap((step) => [
        ...("body" in step ? [step.body] : []),
        ...("prompt" in step && step.prompt ? [step.prompt] : []),
        ...("explain" in step && step.explain ? [step.explain] : []),
      ]),
    );
    const formulas = texts
      .flatMap((t) => [t.es, t.en])
      .flatMap((s) => [...s.matchAll(/\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$])+?)\$/g)])
      .map((m) => m[1] ?? m[2]);
    expect(formulas.length).toBeGreaterThan(20);
    for (const tex of formulas) expect(() => katex.renderToString(tex), tex).not.toThrow();
  });
});
