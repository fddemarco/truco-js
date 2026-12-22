/** Checks any course holds together: used by each game's course tests. */
import type { Course, Step, Text } from "./course";

const filled = (text: Text) => text.es.trim() !== "" && text.en.trim() !== "";

/** The problems found in a course (none: it's fine). */
export function courseProblems(course: Course): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  for (const level of course.levels) {
    if (ids.has(level.id)) out.push(`${level.id}: repeated id`);
    ids.add(level.id);
    if (!filled(level.title) || !filled(level.summary)) out.push(`${level.id}: missing text`);
    if (!level.steps.length) out.push(`${level.id}: no steps`);
    if ("href" in level.practice) {
      if (!level.practice.href.startsWith("/")) out.push(`${level.id}: practice needs a page`);
    } else {
      const seats = level.practice.body({ name: "x", character: null }).seats;
      if (seats.filter((s) => s.kind === "human").length !== 1)
        out.push(`${level.id}: practice needs one human`);
    }
    level.steps.forEach((step: Step, i) => {
      const where = `${level.id} step ${i + 1}`;
      const texts = step.kind === "info" ? [step.title, step.body] : [step.prompt, step.explain];
      if (!texts.every(filled)) out.push(`${where}: missing text`);
      for (const row of step.rows ?? [])
        for (const c of row.cards)
          if (c.suit === "comodin" ? c.number > 2 : c.number < 1 || c.number > 12)
            out.push(`${where}: bad card`);
      if (step.kind === "choice") {
        if (step.options.length < 2) out.push(`${where}: fewer than two options`);
        if (!(step.answer >= 0 && step.answer < step.options.length))
          out.push(`${where}: answer out of range`);
        if (step.options.some((o) => !o.text && !o.cards?.length))
          out.push(`${where}: empty option`);
      }
      if (step.kind === "number" && !Number.isInteger(step.answer))
        out.push(`${where}: answer not a whole number`);
    });
  }
  return out;
}
