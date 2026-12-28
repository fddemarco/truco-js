// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ruleHtml, SECTIONS } from "./index";

const files = import.meta.glob("./*/*.md", { query: "?raw", import: "default", eager: true });

describe("ruleHtml", () => {
  it("renders a section's markdown without its title", () => {
    const html = ruleHtml("envido", "en")!;
    expect(html).toContain("<table>");
    expect(html).not.toContain("<h1");
  });

  it("returns undefined for an unknown section", () => {
    expect(ruleHtml("missing", "es")).toBeUndefined();
  });
});

describe("SECTIONS", () => {
  it("lists every page, in both languages, under its own title", () => {
    const listed = SECTIONS.flatMap(({ slug, title }) =>
      (["es", "en"] as const).map((locale) => {
        expect(files[`./${locale}/${slug}.md`]).toMatch(new RegExp(`^# ${title[locale]}\n`));
        return `./${locale}/${slug}.md`;
      }),
    );
    expect(Object.keys(files).sort()).toEqual(listed.sort());
  });
});
