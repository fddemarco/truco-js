import { marked } from "marked";
import { flags } from "$lib/flags";
import type { Locale } from "$lib/i18n.svelte";

/**
 * Truco's rules for a player, by topic: docs/reglamento-truco.md, shorter and without its numbers.
 * Each page is `./<locale>/<slug>.md`. What is between `<!-- interactive -->` and
 * `<!-- /interactive -->` shows only where there is an interactive mode.
 */
export interface RuleSection {
  slug: string;
  title: Record<Locale, string>;
}

export const SECTIONS: RuleSection[] = [
  { slug: "partido", title: { es: "El partido y el reparto", en: "The partido and the deal" } },
  { slug: "mano", title: { es: "La mano y las cartas", en: "The mano and the cards" } },
  { slug: "envido", title: { es: "El envido", en: "The envido" } },
  { slug: "truco", title: { es: "El truco", en: "The truco" } },
  { slug: "senas", title: { es: "Las señas", en: "The señas" } },
  { slug: "pica-pica", title: { es: "El pica-pica", en: "The pica-pica" } },
];

const files = import.meta.glob("./*/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function ruleMarkdown(slug: string, locale: Locale): string | undefined {
  return files[`./${locale}/${slug}.md`];
}

/** Rendered HTML of a section, without its `# title` line (the page shows the title). */
export function ruleHtml(slug: string, locale: Locale): string | undefined {
  const page = ruleMarkdown(slug, locale);
  if (page === undefined) return undefined;
  const other = /<!-- interactive -->[^]*?<!-- \/interactive -->/g;
  const markdown = flags.interactive ? page : page.replace(other, "");
  return marked.parse(markdown.replace(/^# .*\n/, ""), { async: false });
}
