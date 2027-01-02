/**
 * The marks in what the story says: `**envido**` for what is sung or answered, in bold, and `*hand*`
 * for truco's other words, in italics. Only the English has them: there those words are foreign.
 */
export interface Part {
  as: "strong" | "em" | null;
  text: string;
}

export function parts(marked: string): Part[] {
  const found: Part[] = [];
  let from = 0;
  for (const mark of marked.matchAll(/\*\*(.+?)\*\*|\*(.+?)\*/g)) {
    if (mark.index > from) found.push({ as: null, text: marked.slice(from, mark.index) });
    found.push({ as: mark[1] ? "strong" : "em", text: mark[1] ?? mark[2] });
    from = mark.index + mark[0].length;
  }
  if (from < marked.length) found.push({ as: null, text: marked.slice(from) });
  return found;
}

/** The words alone: for a label, and to count the letters. */
export const plain = (marked: string): string =>
  parts(marked)
    .map(({ text }) => text)
    .join("");
