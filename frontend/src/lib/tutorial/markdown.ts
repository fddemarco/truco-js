/**
 * Lesson text: inline markdown with LaTeX math, rendered by KaTeX. `$…$` is inline math and
 * `$$…$$` a displayed formula on its own line. Math is cut out before markdown runs (so `_`
 * and `*` inside a formula stay TeX) and put back afterwards. `\$` is a literal dollar.
 */
import katex from "katex";
import { marked } from "marked";

const MATH = /\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$])+?)\$/g;

export function renderMath(tex: string, display: boolean): string {
  return katex.renderToString(tex.trim(), {
    displayMode: display,
    throwOnError: false,
    output: "htmlAndMathml",
    strict: "ignore",
  });
}

export function lessonMarkdown(text: string): string {
  const formulas: string[] = [];
  const marked_ = text.replace(MATH, (_, display?: string, inline?: string) => {
    formulas.push(renderMath(display ?? inline ?? "", display !== undefined));
    return `@@MATH${formulas.length - 1}@@`;
  });
  const html = marked.parseInline(marked_.replaceAll("\\$", "$")) as string;
  // "75 %" never splits at the end of a line.
  return html
    .replace(/(\d) %/g, "$1\u00a0%")
    .replace(/@@MATH(\d+)@@/g, (_, i) => formulas[Number(i)]);
}
