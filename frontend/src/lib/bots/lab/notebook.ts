/**
 * The lab notebook: one markdown note per experiment in `notebook/notes/NNNN-slug.md`. The
 * hypothesis is written before the run, the results after it, the verdict last.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const NOTES = fileURLToPath(new URL("../notebook/notes/", import.meta.url));
export const VERDICTS = ["keep", "drop", "iterate"] as const;
export type Verdict = (typeof VERDICTS)[number];

export type Note = { id: string; path: string; text: string; verdict: Verdict | null };

export function notes(): Note[] {
  if (!existsSync(NOTES)) return [];
  return readdirSync(NOTES)
    .filter((f) => /^\d{4}-.*\.md$/.test(f))
    .sort()
    .map((f) => {
      const text = readFileSync(NOTES + f, "utf8");
      const m = text.match(/^Verdict: (keep|drop|iterate)$/m);
      return { id: f.slice(0, 4), path: NOTES + f, text, verdict: (m?.[1] as Verdict) ?? null };
    });
}

export function find(id: string): Note {
  const note = notes().find((n) => n.id === id.padStart(4, "0"));
  if (!note) throw new Error(`no note ${id}`);
  return note;
}

/** Opens a note with its hypothesis, before anything runs. */
export function open(slug: string, hypothesis: string, command: string): Note {
  mkdirSync(NOTES, { recursive: true });
  const last = notes().at(-1);
  const id = String((last ? Number(last.id) : 0) + 1).padStart(4, "0");
  const path = `${NOTES}${id}-${slug.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.md`;
  const date = new Date().toISOString().slice(0, 10);
  const text =
    `# ${id} ${slug}\n\n${date}\n\n## Hypothesis\n\n${hypothesis}\n\n` +
    `## Command\n\n\`\`\`\n${command}\n\`\`\`\n`;
  writeFileSync(path, text);
  return { id, path, text, verdict: null };
}

export function addResults(note: Note, markdown: string): void {
  writeFileSync(note.path, readFileSync(note.path, "utf8") + `\n## Results\n\n${markdown}\n`);
}

export function close(note: Note, verdict: Verdict, summary: string): void {
  if (note.verdict) throw new Error(`note ${note.id} already has a verdict: ${note.verdict}`);
  writeFileSync(note.path, note.text + `\n## Verdict\n\nVerdict: ${verdict}\n\n${summary}\n`);
}
