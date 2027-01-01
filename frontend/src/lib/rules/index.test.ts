// @vitest-environment node
import { describe, expect, it } from "vitest";
import { flags, type Flags } from "$lib/flags";
import { ruleHtml, SECTIONS } from "./index";

const files = import.meta.glob("./*/*.md", { query: "?raw", import: "default", eager: true });

describe("ruleHtml", () => {
  it("renders a section's markdown without its title", () => {
    const html = ruleHtml("envido", "en")!;
    expect(html).toContain("<table>");
    expect(html).not.toContain("<h1");
  });

  it("says nothing of the interactive mode where there is none", () => {
    const pages = () =>
      SECTIONS.flatMap(({ slug }) => [ruleHtml(slug, "es")!, ruleHtml(slug, "en")!]).join();
    expect(pages()).not.toMatch(/interactiv|reclam|estricto|strict/i);
    (flags as Flags).interactive = true;
    expect(pages()).toMatch(/interactivo/);
    (flags as Flags).interactive = false;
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
